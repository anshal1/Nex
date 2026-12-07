import autocannon from "autocannon";

const results = await Promise.all([
  // autocannon({
  //   url: "http://localhost:3000/",
  //   connections: 50,
  //   duration: 10,
  // }),
  autocannon({
    url: "http://localhost:3000/",
    connections: 50,
    duration: 10,
    method: "POST",
    body: JSON.stringify({ test: "Hello" }),
  }),
]);

results.forEach((result: any, index: number) => {
  console.log(`Test ${index + 1}:`);
  console.log(autocannon.printResult(result));
});
