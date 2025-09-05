const express = require("express");
const router = express.Router();    
const { sendPhoneOtp, verifyPhoneOtp, sendEmailOtp, verifyEmailOtp, registerUser, loginUser } = require("../controllers/user.controller"); 
const upload = require('../middlware/multer')
 

router.post("/send-phone-otp", sendPhoneOtp);
router.post("/verify-phone-otp", verifyPhoneOtp);

router.post("/send-email-otp", sendEmailOtp);
router.post("/verify-email-otp", verifyEmailOtp);

router.post("/register", upload.single('profile'), registerUser);
router.post("/login", loginUser);

module.exports = router;
