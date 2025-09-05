const UserModel = require('../models/user.model');
const jwt = require('jsonwebtoken');
const sendEmail = require('../utils/sendMail')
const { uploadOnCloudinary } = require('../utils/cloudinary')
const bcrypt = require("bcrypt")

let otpStore = {};

exports.sendPhoneOtp = async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ message: "Phone number required" });

    const existing = await UserModel.findOne({ phone });
    if (existing) return res.status(409).json({ message: "Phone number already registered" });

    const otp = "000000";
    //     Math.floor(100000 + Math.random() * 900000).toString();
    otpStore[phone] = { otp, expires: Date.now() + 5 * 60 * 1000, verified: false };

    console.log("OTP sent to phone:", phone, "=>", otp);

    res.json({ message: "OTP sent to phone" });
  } catch (err) {
    res.status(500).json({ message: "Error sending phone OTP", error: err.message });
  }
};

exports.verifyPhoneOtp = async (req, res) => {
  const { phone, otp } = req.body;
  const entry = otpStore[phone];
  if (!entry) return res.status(400).json({ message: "No OTP found for this phone" });

  if (entry.expires < Date.now()) return res.status(400).json({ message: "OTP expired" });

  if (entry.otp !== otp) return res.status(400).json({ message: "Invalid OTP" });

  entry.verified = true;
  res.json({ message: "Phone verified successfully" });
};

exports.sendEmailOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email required" });

    const existing = await UserModel.findOne({ email });
    if (existing) return res.status(409).json({ message: "Email already registered" });

    const otp = "000000";
    //      Math.floor(100000 + Math.random() * 900000).toString();
    otpStore[email] = { otp, expires: Date.now() + 5 * 60 * 1000, verified: false };

    const subject = "Your OTP Code for Verification";
    const message = `
      <div style="font-family: Arial, sans-serif; padding:20px;">
        <h2 style="color:#333;">Email Verification</h2>
        <p>Dear User,</p>
        <p>Your OTP for email verification is:</p>
        <div style="font-size:22px; font-weight:bold; background:#f3f3f3; padding:10px 20px; border-radius:8px; display:inline-block; margin:15px 0; letter-spacing:2px;">
          ${otp}
        </div>
        <p>This OTP is valid for <b>2 minutes</b>. Do not share it with anyone.</p>
        <p style="color:#555;">Best Regards,<br/>Team Dilbahar</p>
      </div>
    `;

    const sent = await sendEmail(email, subject, message);
    if (!sent) return res.status(500).json({ message: "Failed to send OTP email" });

    res.json({ message: "OTP sent to email" });
  } catch (err) {
    res.status(500).json({ message: "Error sending email OTP", error: err.message });
  }
};

exports.verifyEmailOtp = async (req, res) => {
  const { email, otp } = req.body;
  const entry = otpStore[email];
  if (!entry) return res.status(400).json({ message: "No OTP found for this email" });

  if (entry.expires < Date.now()) return res.status(400).json({ message: "OTP expired" });

  if (entry.otp !== otp) return res.status(400).json({ message: "Invalid OTP" });

  entry.verified = true;
  res.json({ message: "Email verified successfully" });
};

exports.registerUser = async (req, res) => {
  try {
    const { name, phone, email, password } = req.body;

    if (!phone || !email || !password || !name) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const phoneEntry = otpStore[phone];
    if (!phoneEntry || !phoneEntry.verified) {
      return res.status(400).json({ message: "Phone not verified" });
    }

    const emailEntry = otpStore[email];
    if (!emailEntry || !emailEntry.verified) {
      return res.status(400).json({ message: "Email not verified" });
    }

    const exists = await UserModel.findOne({ $or: [{ phone }, { email }] });
    if (exists) {
      return res.status(409).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await UserModel.create({
      name,
      phone,
      email,
      password: hashedPassword
    });

    delete otpStore[phone];
    delete otpStore[email];

    res.status(201).json({ message: "User registered successfully", user });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ message: "Error registering user", error: err.message });
  }
};

exports.loginUser = async (req, res) => {
  try {

    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const user = await UserModel.findOne({ $or: [{ phone: identifier }, { email: identifier }] });

    if (!user) {
      return res.status(401).json({ message: "User Not Found." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials." });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

    res.cookie("token", token, {
      secure: true,
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: "none",
      path: "/",
    });

    res.json({ message: "Login successful", token });


  } catch (err) {
    res.status(500).json({ message: "Server Error", error: err.message })
  }
}