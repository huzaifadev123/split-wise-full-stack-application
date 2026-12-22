import dns from "node:dns";
import mongoose from "mongoose";
import { z } from "zod";

const srvDnsErrors = new Set([
  "ECONNREFUSED",
  "EREFUSED",
  "ENOTFOUND",
  "SERVFAIL",
  "ETIMEOUT",
]);
const fallbackDnsServers = ["1.1.1.1", "8.8.8.8"];

function configuredDnsServers() {
  const value = process.env.MONGODB_DNS_SERVERS;
  if (!value) return fallbackDnsServers;

  return value
    .split(",")
    .map((server) => server.trim())
    .filter(Boolean);
}

export async function connectToDatabase() {
  const parsedUri = z
    .string({ error: "MONGODB_URI must be set." })
    .min(1, { error: "MONGODB_URI must be set." })
    .safeParse(process.env.MONGODB_URI);
  if (!parsedUri.success) {
    throw new Error(
      parsedUri.error.issues[0]?.message || "Invalid MongoDB URI.",
    );
  }

  const uri = `${parsedUri.data}/splitwise`;

  try {
    await mongoose.connect(uri);
  } catch (error) {
    const isSrvUri = parsedUri.data.startsWith("mongodb+srv://");
    if (!isSrvUri || !srvDnsErrors.has(error?.code)) throw error;

    dns.setServers(configuredDnsServers());
    try {
      await mongoose.connect(uri);
    } catch (retryError) {
      const dnsError = new Error(
        "MongoDB Atlas SRV DNS lookup failed. Check network DNS access or set MONGODB_DNS_SERVERS to reachable DNS servers.",
        { cause: retryError },
      );
      dnsError.code = retryError?.code || error.code;
      throw dnsError;
    }
  }
}
