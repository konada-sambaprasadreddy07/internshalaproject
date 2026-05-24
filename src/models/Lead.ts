import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ILead extends Document {
  name: string;
  phoneNumber: string;
  city: string;
  serviceId: mongoose.Types.ObjectId;
  description: string;
  assignedProviders: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const LeadSchema: Schema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    phoneNumber: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    serviceId: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
    description: { type: String, required: true, trim: true },
    assignedProviders: [{ type: Schema.Types.ObjectId, ref: 'Provider' }],
  },
  { timestamps: true }
);

// Database-level constraint: duplicate phone number for the same service is forbidden
LeadSchema.index({ phoneNumber: 1, serviceId: 1 }, { unique: true });

const Lead: Model<ILead> =
  mongoose.models.Lead || mongoose.model<ILead>('Lead', LeadSchema);

export default Lead;
