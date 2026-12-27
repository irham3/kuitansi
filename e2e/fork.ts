// End to end against the real BNB Chain contracts on a local fork. Costs nothing.
// CIRCUITS_DIR=<v2-monorepo>/packages/circuits/build npm run e2e
// Needs anvil (Foundry) and a BNB RPC with recent archive state (FORK_URL).
import { writeFile } from "node:fs/promises";
import { PoseidonHashService, serializePaymentRequest } from "@0xbow/privacy-pools-v2-sdk";
import { createPublicClient, createTestClient, createWalletClient, formatEther, http, parseAbi, parseEther, toHex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { bsc } from "viem/chains";
import { startFork } from "./anvil";
import { encodeInvoice } from "../src/core/invoice";
import { chooseNote, recordPayment } from "../src/core/lineage";
import { verifyReceipt } from "../src/core/receipt";
import { BNB, COMMITMENTS_ABI } from "../src/pool/bnb";
import { payeeReceipt, payerReceipt } from "../src/pool/receipt";
import { estimateFee, freshOption, withdrawable } from "../src/pool/relay";
import { fetchRelayer, openSession } from "../src/pool/session";
import { startMockAsp } from "./mock-asp";
import { startMockRelayer } from "./mock-relayer";

const fork = await startFork(process.env["FORK_URL"] ?? "https://bsc-mainnet.public.blastapi.io", 8747);
const rpcUrl = fork.url;
const transport = http(rpcUrl, { timeout: 120_000 });
const client = createPublicClient({ chain: bsc, transport });
const anvil = createTestClient({ chain: bsc, transport, mode: "anvil" });
const step = (message: string) => console.log(`[${((Date.now() - started) / 1000).toFixed(1)}s] ${message}`);
const started = Date.now();
const must = (condition: unknown, message: string) => {
  if (!condition) throw new Error(`FAILED: ${message}`);
  step(`ok: ${message}`);
};

const POSTMAN_ABI = parseAbi(["function updateASPRoot(uint256,bytes)", "function latestASPRoot() view returns (uint256)"]);
// Sender of ASPRegistry.updateASPRoot on mainnet (bscscan, Dec 2026); override if 0xbow rotates it.
const postman = (process.env["POSTMAN"] ?? "0xa05B43E1dcdCe0c6A40471a602038BC346900758") as `0x${string}`;

const forkBlock = await client.getBlockNumber();
// One empty local block, declared as indexed, keeps every later event scan off the
// upstream RPC, whose eth_getLogs is the slow and rate-limited part.
await anvil.mine({ blocks: 1 });
const asp = await startMockAsp(forkBlock + 1n, 8746);
const relayer = await startMockRelayer(await fetchRelayer(), rpcUrl, 8745);
const relayers = [relayer.info];
const circuitArtifactsDir = process.env["CIRCUITS_DIR"];

async function user(account = privateKeyToAccount(generatePrivateKey())) {
  await anvil.setBalance({ address: account.address, value: parseEther("1") });
  const wallet = createWalletClient({ account, chain: bsc, transport });
  const session = await openSession(wallet, account.address, { rpcUrl, aspUrl: asp.url }, { relayers, circuitArtifactsDir });
  return { account, session };
}

step(`fork at block ${forkBlock}`);
const payer = await user();
const payee = await user();
await payer.session.registerKeystore();
await payee.session.registerKeystore();
must(await payee.session.isKeystoreRegistered(), "both wallets registered");

await payer.session.deposit({ tokenId: BNB.native, value: toHex(parseEther("0.03")) });
await payer.session.discoverNotes();
const deposited = (await payer.session.exportAccount()).notes[0];
must(deposited && deposited.status === "PENDING", "deposit is pending until the ASP approves it");

await anvil.impersonateAccount({ address: postman });
await anvil.setBalance({ address: postman, value: parseEther("1") });
async function approve(label: `0x${string}`, commitment: `0x${string}`) {
  const root = await asp.approve(label, commitment, await client.getBlockNumber());
  const publish = await createWalletClient({ account: postman, chain: bsc, transport }).writeContract({
    address: BNB.deployment.aspRegistryAddress,
    abi: POSTMAN_ABI,
    functionName: "updateASPRoot",
    args: [root, toHex("kuitansi-local")],
  });
  await client.waitForTransactionReceipt({ hash: publish });
}
await approve(deposited!.label as `0x${string}`, deposited!.commitment as `0x${string}`);
await payer.session.discoverNotes();
const notes = (await payer.session.exportAccount()).notes.filter((n) => n.status === "ACTIVE");
must(notes.length === 1, "approved deposit is spendable");

const request = await payee.session.generatePaymentRequest({ amount: toHex(parseEther("0.005")), tokenId: BNB.native });
const choice = chooseNote(notes, payee.account.address, parseEther("0.0055"), {});
must(choice && choice.linkedTo.length === 0, "note chosen with no prior counterparty");

step("proving the private transfer");
const prepared = await payer.session.prepareFulfillPaymentRequest({
  paymentRequest: request,
  inputCommitments: [choice!.note.commitment],
});
const before = await client.getBalance({ address: BNB.deployment.poolAddress });
const sent = await payer.session.executeTransfer(prepared.executeOptions);
const after = await client.getBalance({ address: BNB.deployment.poolAddress });
must(before === after, `private transfer moved no BNB out of the pool (${formatEther(after)} BNB held)`);

await payee.session.discoverNotes();
const received = (await payee.session.exportAccount()).notes.filter((n) => n.status === "ACTIVE");
must(received.length === 1 && BigInt(received[0]!.value) === parseEther("0.005"), "payee discovered exactly 0.005 BNB");

const receipt = payerReceipt(prepared, sent.txReceipt.txHash, "Invoice 001");
must(receipt.note.label === deposited!.label, "receipt carries the payer's deposit label (the leak we warn about)");
const hasher = await PoseidonHashService.create();
const context = {
  chainId: BNB.chainId,
  poolAddress: BNB.deployment.poolAddress,
  tokenId: BNB.native,
  hash: (inputs: `0x${string}`[]) => hasher.hash(inputs),
  commitmentTimestamp: (commitment: bigint) =>
    client.readContract({ address: BNB.deployment.poolAddress, abi: COMMITMENTS_ABI, functionName: "commitments", args: [commitment] }),
};
const paid = await verifyReceipt(receipt, context, request);
must(paid.ok && paid.recipient === "invoice", "payer's receipt verifies against the invoice and the chain");
must(!(await verifyReceipt({ ...receipt, note: { ...receipt.note, value: toHex(parseEther("0.5")) } }, context)).ok, "forged amount is rejected");
const income = await verifyReceipt(payeeReceipt(received[0]!, "Invoice 001"), context);
must(income.ok && income.recipient === "wallet", "payee's receipt verifies and names their wallet");

const book = recordPayment({}, choice!.note.label, payee.account.address);
await payer.session.discoverNotes();
const change = (await payer.session.exportAccount()).notes.filter((n) => n.status === "ACTIVE");
const second = chooseNote(change, payer.account.address, parseEther("0.001"), book);
must(second && second.linkedTo.length === 1, "change from the same deposit is flagged as linking the two payees");

step("proving a second payment, sent by the relayer");
const relayedRequest = await payee.session.generatePaymentRequest({ amount: toHex(parseEther("0.004")), tokenId: BNB.native });
const relayed = await payer.session.prepareFulfillPaymentRequest({ paymentRequest: relayedRequest, inputCommitments: [second!.note.commitment] });
must(relayed.relayOptions[0], "relayer quoted the payment");
const relayedTx = await payer.session.relayTransfer(relayed.relayOptions[0]!);
const onChain = await client.getTransaction({ hash: relayedTx.txReceipt.txHash as `0x${string}` });
must(onChain.from.toLowerCase() === relayer.info.address.toLowerCase(), "relayer sent the payment, not the payer");
const { logs } = await client.getTransactionReceipt({ hash: onChain.hash });
const trace = [onChain.input, ...logs.flatMap((log) => [...log.topics, log.data])].join().toLowerCase();
must(![payer, payee].some(({ account }) => trace.includes(account.address.slice(2).toLowerCase())), "neither wallet appears in the relayed payment");
must((await verifyReceipt(payerReceipt(relayed, onChain.hash, "Invoice 002"), context, relayedRequest)).ok, "relayed payment's receipt verifies");

// A second device: same wallet, empty storage. Invoice notes need the sealed backup.
const backup = await payee.session.exportAccountSealed("correct horse battery");
asp.rewindSnapshot();
const restored = await user(payee.account);
const activeNotes = async () => {
  await restored.session.discoverNotes();
  return (await restored.session.exportAccount()).notes.filter((n) => n.status === "ACTIVE");
};
must((await activeNotes()).length === 0, "a new device cannot see invoice payments without the backup");
await restored.session.importAccountSealed(backup, "correct horse battery");
const recovered = await activeNotes();
must(recovered.length === 2, "sealed backup brings both payments back");

step("taking back a deposit that was never approved");
await payer.session.deposit({ tokenId: BNB.native, value: toHex(BNB.minDeposit) });
await payer.session.discoverNotes();
const waiting = (await payer.session.exportAccount()).notes.find((n) => n.status === "PENDING")!;
const poorer = await client.getBalance({ address: payer.account.address });
await payer.session.rageQuit({ commitment: waiting.commitment });
const returned = (await client.getBalance({ address: payer.account.address })) - poorer;
must(returned > (BNB.minDeposit * 9n) / 10n, "an unapproved deposit went back to its owner");

step("proving the withdrawal, sent by the relayer");
const destination = privateKeyToAccount(generatePrivateKey()).address;
const leaving = recovered.find((n) => BigInt(n.value) === parseEther("0.005"))!;
const prepareExit = async (amount: bigint) => {
  const { relayerOptions } = await restored.session.prepareWithdraw({
    inputCommitments: [leaving.commitment],
    amount: toHex(amount),
    tokenId: BNB.native,
    recipientAddress: destination,
  });
  return relayerOptions[0];
};
const whole = BigInt(leaving.value);
const refusal = await restored.session.relayWithdraw(await freshOption(() => prepareExit(whole))).then(() => "", String);
must(refusal.includes("Insufficient value"), "a whole note cannot leave through the relayer: the fee comes on top");

const leavingAmount = withdrawable(whole, await estimateFee("receive", whole));
const exit = await restored.session.relayWithdraw(await freshOption(() => prepareExit(leavingAmount)));
const exitTx = await client.getTransaction({ hash: exit.txHash as `0x${string}` });
must(exitTx.from.toLowerCase() === relayer.info.address.toLowerCase(), "relayer sent the withdrawal, not the payee");
const arrived = await client.getBalance({ address: destination });
must(arrived === leavingAmount, `an empty wallet received exactly ${formatEther(arrived)} BNB`);

// KEEP_DIR leaves the fork running for a browser session against it (see README).
const keep = process.env["KEEP_DIR"];
if (keep) {
  await writeFile(`${keep}/receipt.json`, JSON.stringify(receipt));
  await writeFile(`${keep}/invoice.txt`, encodeInvoice({ v: 1, from: "Studio Ayu", memo: "Invoice 001", request: serializePaymentRequest(request) }));
  const devKey = generatePrivateKey();
  await anvil.setBalance({ address: privateKeyToAccount(devKey).address, value: parseEther("1") });
  await writeFile(`${keep}/dev.env`, `VITE_RPC_URL=${rpcUrl}\nVITE_ASP_URL=${asp.url}\nVITE_DEV_KEY=${devKey}\n`);
  asp.enableDevApprove(approve);
  step("fork left running; stop with Ctrl+C");
  await new Promise(() => {});
}
asp.close();
relayer.close();
fork.stop();
step("done");
process.exit(0);
