async function test_fetch(url: string, method: string) {
  const data = await fetch(url, {
    method,
  });
  const res = await data.json();
  console.log(res);
}

export async function test(url: string, method: string) {
  const total = 10000;
  let completed = 0;
  let failed = 0;

  const start = Date.now();

  await Promise.all(
    Array.from({ length: total }, async () => {
      try {
        const response = await fetch(url, { method });

        await response.text();
        completed++;
      } catch (err) {
        console.error(err);
        failed++;
      }
    }),
  );

  console.log({
    completed,
    failed,
    duration: `${(Date.now() - start) / 1000}s`,
  });
}
