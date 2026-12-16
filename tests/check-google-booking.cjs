const { verifyGoogleBooking } = require("../src/lib/google-booking-authorization.ts");

verifyGoogleBooking(process.env).then(({ mode }) => {
  console.log(mode === "simulation"
    ? "Simulation active. Google was not contacted."
    : `Google booking verification passed for ${mode}. No event or email was created.`);
}).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
