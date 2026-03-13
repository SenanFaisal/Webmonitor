import mongoose, { Schema, Document, Types } from 'mongoose'

// Individual check result type
export interface CheckResult extends Document {
  type: 'http' | 'dns' | 'ssl' | 'ping'
  status: 'up' | 'down'
  responseTime?: number
  statusCode?: number
  error?: string
  details?: Record<string, any>
  timestamp: Date
}

// Incident Log - groups multiple checks
export interface IncidentLog extends Document {
  _id: Types.ObjectId
  siteId: string
  url: string
  siteName: string
  status: 'up' | 'down'
  severity: 'critical' | 'warning' | 'info'
  checks: CheckResult[]
  summary: string
  startTime: Date
  endTime?: Date
  resolution?: string
  alertSent: boolean
  createdAt: Date
  updatedAt: Date
}

// Check Result Schema
const checkResultSchema = new Schema({
  type: {
    type: String,
    enum: ['http', 'dns', 'ssl', 'ping'],
    required: true
  },
  status: {
    type: String,
    enum: ['up', 'down'],
    required: true
  },
  responseTime: Number,
  statusCode: Number,
  error: String,
  details: Schema.Types.Mixed,
  timestamp: {
    type: Date,
    default: Date.now
  }
})

// Incident Log Schema
const incidentLogSchema = new Schema(
  {
    siteId: {
      type: String,
      required: true,
      index: true
    },
    url: {
      type: String,
      required: true
    },
    siteName: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ['up', 'down'],
      required: true
    },
    severity: {
      type: String,
      enum: ['critical', 'warning', 'info'],
      default: 'warning'
    },
    checks: [checkResultSchema],
    summary: String,
    startTime: {
      type: Date,
      required: true,
      index: true
    },
    endTime: Date,
    resolution: String,
    alertSent: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    collection: 'incident_logs'
  }
)

// Create indexes for better query performance
incidentLogSchema.index({ siteId: 1, startTime: -1 })
incidentLogSchema.index({ status: 1, startTime: -1 })

export const IncidentLogModel = mongoose.models.IncidentLog || mongoose.model('IncidentLog', incidentLogSchema, 'incident_logs')

// ==================== SCREENSHOT MODELS ====================

export interface Screenshot extends Document {
  _id: Types.ObjectId
  siteId: string
  url: string
  filePath: string // local file path or URL
  fileSize: number
  hash: string // for comparison
  capturedAt: Date
  width: number
  height: number
  metadata?: Record<string, any>
  createdAt: Date
}

const screenshotSchema = new Schema(
  {
    siteId: {
      type: String,
      required: true,
      index: true
    },
    url: {
      type: String,
      required: true
    },
    filePath: {
      type: String,
      required: true
    },
    fileSize: Number,
    hash: {
      type: String,
      index: true
    },
    capturedAt: {
      type: Date,
      required: true,
      index: true
    },
    width: Number,
    height: Number,
    metadata: Schema.Types.Mixed
  },
  {
    timestamps: true,
    collection: 'screenshots'
  }
)

screenshotSchema.index({ siteId: 1, capturedAt: -1 })

export const ScreenshotModel = mongoose.models.Screenshot || mongoose.model('Screenshot', screenshotSchema, 'screenshots')

// ==================== SCREENSHOT COMPARISON MODELS ====================

export interface ScreenshotComparison extends Document {
  _id: Types.ObjectId
  siteId: string
  beforeScreenshotId: Types.ObjectId
  afterScreenshotId: Types.ObjectId
  differencePercentage: number
  hasSignificantChanges: boolean
  changeType: 'ui-change' | 'anomaly' | 'normal' | 'possible-hack'
  description: string
  metadata?: Record<string, any>
  createdAt: Date
}

const screenshotComparisonSchema = new Schema(
  {
    siteId: {
      type: String,
      required: true,
      index: true
    },
    beforeScreenshotId: {
      type: Schema.Types.ObjectId,
      ref: 'Screenshot',
      required: true
    },
    afterScreenshotId: {
      type: Schema.Types.ObjectId,
      ref: 'Screenshot',
      required: true
    },
    differencePercentage: {
      type: Number,
      required: true
    },
    hasSignificantChanges: {
      type: Boolean,
      default: false
    },
    changeType: {
      type: String,
      enum: ['ui-change', 'anomaly', 'normal', 'possible-hack'],
      default: 'normal'
    },
    description: String,
    metadata: Schema.Types.Mixed
  },
  {
    timestamps: true,
    collection: 'screenshot_comparisons'
  }
)

screenshotComparisonSchema.index({ siteId: 1, createdAt: -1 })

export const ScreenshotComparisonModel = mongoose.models.ScreenshotComparison || mongoose.model('ScreenshotComparison', screenshotComparisonSchema, 'screenshot_comparisons')

// ==================== UPTIME PREDICTION MODELS ====================

export interface UptimePrediction extends Document {
  _id: Types.ObjectId
  siteId: string
  url: string
  predictionTime: Date
  predictedStatus: 'up' | 'down' | 'degraded'
  confidence: number // 0-100
  reason: string
  baseMetrics: {
    availabilityScore: number
    avgResponseTime: number
    incidentFrequency: number
    lastIncident?: Date
  }
  createdAt: Date
}

const uptimePredictionSchema = new Schema(
  {
    siteId: {
      type: String,
      required: true,
      index: true
    },
    url: {
      type: String,
      required: true
    },
    predictionTime: {
      type: Date,
      required: true
    },
    predictedStatus: {
      type: String,
      enum: ['up', 'down', 'degraded'],
      required: true
    },
    confidence: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    reason: String,
    baseMetrics: {
      availabilityScore: Number,
      avgResponseTime: Number,
      incidentFrequency: Number,
      lastIncident: Date
    }
  },
  {
    timestamps: true,
    collection: 'uptime_predictions'
  }
)

uptimePredictionSchema.index({ siteId: 1, predictionTime: -1 })

export const UptimePredictionModel = mongoose.models.UptimePrediction || mongoose.model('UptimePrediction', uptimePredictionSchema, 'uptime_predictions')

// ==================== USER JOURNEY MODELS ====================

export interface UserJourneyStep {
  action: string
  selector?: string
  value?: string
  waitTime?: number
  expectedResult?: string
}

export interface UserJourney extends Document {
  _id: Types.ObjectId
  siteId: string
  url: string
  name: string
  description?: string
  steps: UserJourneyStep[]
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

const userJourneyStepSchema = new Schema({
  action: {
    type: String,
    enum: ['navigate', 'click', 'fill', 'wait', 'screenshot', 'check'],
    required: true
  },
  selector: String,
  value: String,
  waitTime: Number,
  expectedResult: String
})

const userJourneySchema = new Schema(
  {
    siteId: {
      type: String,
      required: true,
      index: true
    },
    url: {
      type: String,
      required: true
    },
    name: {
      type: String,
      required: true
    },
    description: String,
    steps: [userJourneyStepSchema],
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    collection: 'user_journeys'
  }
)

export const UserJourneyModel = mongoose.models.UserJourney || mongoose.model('UserJourney', userJourneySchema, 'user_journeys')

// ==================== USER JOURNEY RESULT MODELS ====================

export interface UserJourneyResult extends Document {
  _id: Types.ObjectId
  journeyId: Types.ObjectId
  siteId: string
  status: 'success' | 'failed'
  responseTime: number
  failedStep?: number
  failureReason?: string
  screenshots: string[]
  executedAt: Date
  createdAt: Date
}

const userJourneyResultSchema = new Schema(
  {
    journeyId: {
      type: Schema.Types.ObjectId,
      ref: 'UserJourney',
      required: true
    },
    siteId: {
      type: String,
      required: true,
      index: true
    },
    status: {
      type: String,
      enum: ['success', 'failed'],
      required: true
    },
    responseTime: Number,
    failedStep: Number,
    failureReason: String,
    screenshots: [String],
    executedAt: {
      type: Date,
      required: true
    }
  },
  {
    timestamps: true,
    collection: 'user_journey_results'
  }
)

userJourneyResultSchema.index({ siteId: 1, executedAt: -1 })
userJourneyResultSchema.index({ journeyId: 1, executedAt: -1 })

export const UserJourneyResultModel = mongoose.models.UserJourneyResult || mongoose.model('UserJourneyResult', userJourneyResultSchema, 'user_journey_results')
