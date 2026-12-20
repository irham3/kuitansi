import { describe, expect, it } from "vitest";
import { parseSeeds } from "../src/pool/snapshot";

const row = (leaf: string, leafIndex: string) => ({ leaf, leafIndex });

describe("leaf seeds from the ASP snapshot", () => {
  it("orders leaves by index, whatever order the rows arrive in", () => {
    const seeds = parseSeeds({ snapshotBlockNumber: "9", leaves: [row("11", "1"), row("10", "0")], keystoreLeaves: [] });
    expect(seeds.state).toEqual({ toBlock: 9n, leaves: ["0xa", "0xb"] });
  });

  it("refuses a snapshot with a hole or a repeated index", () => {
    for (const leaves of [[row("1", "1")], [row("1", "0"), row("2", "0")]]) {
      expect(() => parseSeeds({ snapshotBlockNumber: "9", leaves, keystoreLeaves: [] })).toThrow("gaps or duplicate");
    }
  });
});
