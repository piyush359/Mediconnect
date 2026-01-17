const mongoose = require("mongoose");
await axios.post(
  "http://localhost:5000/api/appointments",
  form
);


const appointmentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true
  },
  doctor: {
    type: String,
    required: true
  },
  date: {
    type: String,
    required: true
  },
  status: {
    type: String,
    default: "Pending"
  }
}, {
  timestamps: true
});

module.exports = mongoose.model("Appointment", appointmentSchema);
