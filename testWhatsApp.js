
require("dotenv").config();

const sendTestMessage = async () => {
  try {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;

    const auth = Buffer.from(`${sid}:${token}`).toString("base64");

    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          From: "whatsapp:+14155238886",
          To: "whatsapp:+916287755372",
          Body: "Test message from Doctor Appointment Booking System!",
        }),
      }
    );

    const result = await response.json();

    console.log("HTTP Status:", response.status);
    console.log("Twilio Status:", result.status);
   console.log("HTTP Status:", response.status);
console.log("Complete Twilio Response:");
console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.log("Request Error:", error.message);
  }
};

sendTestMessage();
