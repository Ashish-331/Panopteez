const express = require('express');
const app = express();
app.use(express.json());
app.use(express.static('public'));

let metrics = []; // just an array in memory — wiped if the server restarts

app.post('/metrics', (req, res) => {
  const { host, cpu, mem } = req.body;
  const entry = { host, cpu, mem, timestamp: new Date() };
  metrics.push(entry);
  console.log('Received:', entry);
  res.sendStatus(200);
});

app.get('/latest', (req, res) => {
  res.json(metrics[metrics.length - 1] || { message: 'no data yet' });
});

app.listen(3000, () => console.log('Listening on port 3000'));