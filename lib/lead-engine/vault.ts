import crypto from "node:crypto";

export function encryptVaultValue(plainText: string) {
  const key = getVaultKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);

  return {
    encryptedValue: encrypted.toString("base64"),
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
  };
}

export function decryptVaultValue(input: { encryptedValue: string; iv: string; authTag: string }) {
  const key = getVaultKey();
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(input.iv, "base64"));
  decipher.setAuthTag(Buffer.from(input.authTag, "base64"));

  return Buffer.concat([
    decipher.update(Buffer.from(input.encryptedValue, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

function getVaultKey() {
  const raw = process.env.LEAD_ENGINE_VAULT_KEY;
  if (!raw) {
    throw new Error("LEAD_ENGINE_VAULT_KEY is required for vault operations.");
  }

  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) {
    throw new Error("LEAD_ENGINE_VAULT_KEY must be a base64-encoded 32-byte key.");
  }

  return key;
}
