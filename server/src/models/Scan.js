import mongoose from 'mongoose';

const nodeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    loc: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const edgeSchema = new mongoose.Schema(
  {
    from: { type: String, required: true },
    to: { type: String, required: true },
  },
  { _id: false }
);

const externalSchema = new mongoose.Schema(
  {
    file: { type: String, required: true },
    packages: [{ type: String }],
  },
  { _id: false }
);

const unresolvedSchema = new mongoose.Schema(
  {
    file: { type: String, required: true },
    specifier: { type: String, required: true },
  },
  { _id: false }
);

const skippedSchema = new mongoose.Schema(
  {
    file: { type: String, required: true },
    reason: { type: String, required: true },
  },
  { _id: false }
);

const scanSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    nodes: [nodeSchema],
    edges: [edgeSchema],
    externals: [externalSchema],
    unresolved: [unresolvedSchema],
    skipped: [skippedSchema],
    stats: {
      fileCount: { type: Number, required: true, default: 0 },
      edgeCount: { type: Number, required: true, default: 0 },
      cycleCount: { type: Number, required: true, default: 0 },
    },
    cycles: [[{ type: String }]],
  },
  { timestamps: true }
);

export const Scan = mongoose.model('Scan', scanSchema);
