import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const pendingUserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide your name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please provide your email'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,})+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
    },
    shopName: {
      type: String,
      required: [true, 'Please provide your shop name'],
      trim: true,
    },
    shopType: {
      type: String,
      trim: true,
    },
    emailVerificationOTP: {
      type: String,
      required: true,
    },
    emailVerificationExpires: {
      type: Date,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 1800, // Automatically delete unverified pending registrations after 30 minutes
    },
  }
);

pendingUserSchema.pre('save', async function (next) {
  if (!this.isModified('password') || /^\$2[aby]\$/.test(this.password)) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

pendingUserSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const PendingUser = mongoose.model('PendingUser', pendingUserSchema);

export default PendingUser;
