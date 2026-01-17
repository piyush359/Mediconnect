import { useState } from "react";
import axios from "axios";
import "./AppointmentForm.css";

function AppointmentForm() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    doctor: "",
    date: ""
  });

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submitForm = async (e) => {
    e.preventDefault();
    await axios.post("http://localhost:5000/api/appointments", form);
    alert("✅ Appointment booked successfully!");
  };

  return (
    <div className="appointment-card">
      <h2>Book Appointment</h2>
      <p>Schedule your visit with our specialist doctors</p>

      <form onSubmit={submitForm}>
        <div className="input-group">
          <label>Patient Name</label>
          <input
            type="text"
            name="name"
            placeholder="John Doe"
            onChange={handleChange}
            required
          />
        </div>

        <div className="input-group">
          <label>Email Address</label>
          <input
            type="email"
            name="email"
            placeholder="john@gmail.com"
            onChange={handleChange}
            required
          />
        </div>

        <div className="input-group">
          <label>Select Doctor</label>
          <select name="doctor" onChange={handleChange} required>
            <option value="">Choose doctor</option>
            <option value="Dr. Sharma (Cardiology)">
              Dr. Sharma – Cardiology
            </option>
            <option value="Dr. Verma (Dermatology)">
              Dr. Verma – Dermatology
            </option>
            <option value="Dr. Khan (Orthopedics)">
              Dr. Khan – Orthopedics
            </option>
          </select>
        </div>

        <div className="input-group">
          <label>Appointment Date</label>
          <input type="date" name="date" onChange={handleChange} required />
        </div>

        <button className="book-btn" type="submit">
          Book Appointment
        </button>
      </form>

      <div className="form-footer">
        🏥 Mediconnect • Secure & Trusted Healthcare
      </div>
    </div>
  );
}

export default AppointmentForm;
