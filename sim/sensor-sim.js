const mqtt = require('mqtt');
const { v4: uuidv4 } = require('uuid');

const host = process.env.MQTT_HOST || 'mqtt://localhost:1883';
const sensors = parseInt(process.env.SENSORS || '50', 10); // how many virtual sensors
const rateMs = parseInt(process.env.RATE_MS || '1000', 10); // publish rate per sensor

const client = mqtt.connect(host);

// keep state per sensor for smooth changes
const sensorState = {};

function randStep(value, step, min, max) {
  let newVal = value + (Math.random() * 2 - 1) * step; // step up/down
  if (newVal < min) newVal = min;
  if (newVal > max) newVal = max;
  return newVal;
}

client.on('connect', () => {
  console.log('connected to MQTT', host);

  for (let i = 0; i < sensors; i++) {
    const sensorId = `UHI-${1000 + i}`;

    // initialize each sensor with a baseline
    sensorState[sensorId] = {
      temperature: 20 + Math.random() * 10,
      humidity: 40 + Math.random() * 20,
      surfaceTemp: 30 + Math.random() * 10,
      solarRadiation: 500 + Math.random() * 100,
      windSpeed: 2 + Math.random() * 2
    };

    setInterval(() => {
      const now = new Date().toISOString();
      const state = sensorState[sensorId];

      // gently update state
      state.temperature = randStep(state.temperature, 0.3, 15, 40);
      state.humidity = randStep(state.humidity, 1, 20, 80);
      state.surfaceTemp = randStep(state.surfaceTemp, 0.5, 20, 60);
      state.solarRadiation = randStep(state.solarRadiation, 20, 200, 1000);
      state.windSpeed = randStep(state.windSpeed, 0.2, 0, 10);

      const payload = {
        sensorId,
        timestamp: now,
        location: {
          lat: -37.8 + Math.random() * 0.1,
          lon: 144.96 + Math.random() * 0.1
        },
        temperature: state.temperature.toFixed(2),
        humidity: state.humidity.toFixed(1),
        surfaceTemp: state.surfaceTemp.toFixed(2),
        surfaceType: ['concrete', 'asphalt', 'grass'][Math.floor(Math.random() * 3)],
        landUseType: ['commercial', 'residential'][Math.floor(Math.random() * 2)],
        solarRadiation: Math.round(state.solarRadiation),
        windSpeed: state.windSpeed.toFixed(2),
        seq: uuidv4()
      };

      client.publish(`sensors/${sensorId}`, JSON.stringify(payload), { qos: 0 });
    }, rateMs);
  }
});
