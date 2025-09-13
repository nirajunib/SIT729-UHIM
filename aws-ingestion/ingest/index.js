const { SNSClient, PublishCommand } = require("@aws-sdk/client-sns");
const sns = new SNSClient({});

exports.handler = async (event) => {
  try {
    // Parse body if coming from API Gateway
    const body = event.body ? JSON.parse(event.body) : event;

    // Add server-side timestamp if missing
    if (!body.timestamp) body.timestamp = new Date().toISOString();

    // Publish payload to SNS
    await sns.send(new PublishCommand({
      TopicArn: process.env.SENSOR_TOPIC_ARN,
      Message: JSON.stringify(body)
    }));

    return {
      statusCode: 200,
      body: JSON.stringify({ status: "ok", payload: body })
    };
  } catch (err) {
    console.error("Error in ingest function:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ status: "error", message: err.message })
    };
  }
};
