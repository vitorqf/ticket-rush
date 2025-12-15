export default () => ({
  db: {
    url: process.env.DATABASE_URL,
  },
  queue: {
    jobName: 'expire-seat',
  },
  delayInSeconds: 300,
  delayInMs: 300 * 1000,
});
