import { StreamflowSolana, ICluster, StreamDirection, StreamType } from "@streamflow/stream";

const RPC = process.env.NEXT_PUBLIC_SOLANA_RPC_URL!;
const wallet = process.argv[2] || "FwFQftoipM1Q2itSfzwBpqwNz7jrZkuYHr1S9yNxADYc";

async function main() {
  console.log("Wallet:", wallet);
  console.log("RPC:", RPC.replace(/api-key=[^&]+/, "api-key=***"));
  const client = new StreamflowSolana.SolanaStreamClient(RPC, ICluster.Mainnet);

  console.log("\nAttempting client.get with full diagnostic...");
  try {
    const streams = await client.get({
      address: wallet,
      type: StreamType.All,
      direction: StreamDirection.All,
    });
    console.log("✓ Got", streams.length, "streams");
    for (const [id, s] of streams) {
      console.log(`  ${id} mint=${s.mint} start=${s.start} end=${s.end} dep=${s.depositedAmount?.toString()}`);
    }
  } catch (e) {
    console.error("✗ Threw:");
    console.error(e instanceof Error ? e.stack : e);
  }
}

main();
