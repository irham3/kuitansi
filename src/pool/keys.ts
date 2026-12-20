// The EIP-712 payload is copied from the v2 sample app (MIT, 0xbow):
// apps/sample-web/src/secretDerivationPayload.ts. It must stay byte for byte,
// or a wallet derives a different pool account than in the 0xbow app.
import { APP_IDENTIFIER, CryptoService, type ProtocolKeys } from "@0xbow/privacy-pools-v2-sdk";
import { keccak256, toBytes, toHex, type Address } from "viem";

const PURPOSE =
  "This signature is used to deterministically derive application-specific secrets from your master seed. It is not a transaction and will not cost any gas.";

export function derivationPayload(address: Address) {
  return {
    domain: {
      name: "Standardized Secret Derivation",
      version: "1",
      verifyingContract: "0x0000000000000000000000000000000000000000",
      salt: keccak256(toHex(APP_IDENTIFIER)),
    },
    message: { purpose: PURPOSE, addressHash: keccak256(toBytes(address)) },
    primaryType: "SecretDerivation",
    types: {
      EIP712Domain: [
        { name: "name", type: "string" },
        { name: "version", type: "string" },
        { name: "verifyingContract", type: "address" },
        { name: "salt", type: "bytes32" },
      ],
      SecretDerivation: [
        { name: "purpose", type: "string" },
        { name: "addressHash", type: "bytes32" },
      ],
    },
  } as const;
}

export function deriveKeys(signature: `0x${string}`, address: Address): ProtocolKeys {
  const keys = new CryptoService().deriveKeysFromSignature({
    signature,
    signerAddress: address,
    addressHash: derivationPayload(address).message.addressHash,
    revocableKeyIndex: "0x0",
  });
  return { ...keys, revocableKeyIndex: "0x0" };
}
