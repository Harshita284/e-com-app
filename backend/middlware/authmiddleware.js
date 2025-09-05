const jwt = require("jsonwebtoken");
const UserModel = require("../models/user.model");

const authMiddleware = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(" ")[1] || req.cookies?.token;
    
        if (!token) {
          return res.status(401).json({ message: "Unauthorized. Token missing." });
        }
    
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await UserModel.findById(decoded.id);
    
        if (!user) {
          return res.status(401).json({ message: "User not found." });
        }
    
        req.user = {
          _id: user._id,
          email: user.email,
          name: user.name,
        };
        next();
      } catch (err) {
        return res.status(401).json({ message: "Invalid token", error: err.message });
      }
    };
    
module.exports = authMiddleware;
