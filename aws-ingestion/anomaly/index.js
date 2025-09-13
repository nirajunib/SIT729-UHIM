exports.handler = async (event) => {
  console.log("Anomaly event:", JSON.stringify(event, null, 2));
  return { status: "ok" };
};
