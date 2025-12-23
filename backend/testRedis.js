const redisClient = require("./redisClient");

(async () => {
  await redisClient.set("test_key", "hello redis", { EX: 30 });
  const value = await redisClient.get("test_key");
  console.log(value);
})();
