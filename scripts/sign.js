/* eslint-disable @typescript-eslint/no-require-imports */

const crypto = require("crypto");

const body = JSON.stringify({
  orderId: Number(process.argv[2]),
  status: process.argv[3],
});
const sig = crypto
  .createHmac("sha256", process.env.WEBHOOK_SECRET)
  .update(body)
  .digest("hex");

console.log("BODY:", body);
console.log("SIGNATURE:", sig);