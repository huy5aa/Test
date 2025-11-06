// Optional AES encryption utility (no-op if disabled)
const crypto = require("crypto")

const algorithm = "aes-256-gcm"

/**
 * Encrypt text using AES-256-GCM
 * @param {string} text - Text to encrypt
 * @param {string} key - Encryption key (32 bytes for AES-256)
 * @returns {{iv: string, ciphertext: string, authTag: string}}
 */
function encrypt(text, key) {
  try {
    const keyHash = crypto.createHash("sha256").update(key).digest()
    const iv = crypto.randomBytes(16)
    const cipher = crypto.createCipheriv(algorithm, keyHash, iv)

    let ciphertext = cipher.update(text, "utf8", "hex")
    ciphertext += cipher.final("hex")

    const authTag = cipher.getAuthTag()

    return {
      iv: iv.toString("hex"),
      ciphertext,
      authTag: authTag.toString("hex"),
    }
  } catch (error) {
    console.error("[Encryption] Error:", error.message)
    return null
  }
}

/**
 * Decrypt ciphertext using AES-256-GCM
 * @param {object} encrypted - {iv, ciphertext, authTag}
 * @param {string} key - Encryption key
 * @returns {string|null}
 */
function decrypt(encrypted, key) {
  try {
    const keyHash = crypto.createHash("sha256").update(key).digest()
    const iv = Buffer.from(encrypted.iv, "hex")
    const authTag = Buffer.from(encrypted.authTag, "hex")

    const decipher = crypto.createDecipheriv(algorithm, keyHash, iv)
    decipher.setAuthTag(authTag)

    let plaintext = decipher.update(encrypted.ciphertext, "hex", "utf8")
    plaintext += decipher.final("utf8")

    return plaintext
  } catch (error) {
    console.error("[Encryption] Error:", error.message)
    return null
  }
}

module.exports = { encrypt, decrypt }
