import { CheckResult } from './models'

// DNS Check - using Node's DNS API
export async function performDNSCheck(hostname: string): Promise<Omit<CheckResult, 'timestamp'>> {
  const dns = require('dns').promises
  const startTime = Date.now()
  
  try {
    const addresses = await dns.resolve(hostname)
    const responseTime = Date.now() - startTime
    
    return {
      type: 'dns',
      status: addresses.length > 0 ? 'up' : 'down',
      responseTime,
      details: {
        addresses,
        resolvedCount: addresses.length
      }
    } as any
  } catch (error) {
    const responseTime = Date.now() - startTime
    return {
      type: 'dns',
      status: 'down',
      responseTime,
      error: error instanceof Error ? error.message : 'DNS resolution failed',
      details: {
        errorCode: (error as any).code
      }
    } as any
  }
}

// SSL Certificate Check
export async function performSSLCheck(url: string): Promise<Omit<CheckResult, 'timestamp'>> {
  const https = require('https')
  const startTime = Date.now()
  
  try {
    return new Promise((resolve, reject) => {
      const request = https.get(url, { method: 'HEAD', timeout: 5000 }, (response: any) => {
        const responseTime = Date.now() - startTime
        const cert = response.socket.getPeerCertificate()
        
        if (cert && cert.valid_to) {
          const expiryDate = new Date(cert.valid_to)
          const daysUntilExpiry = Math.floor((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
          
          resolve({
            type: 'ssl',
            status: daysUntilExpiry > 7 ? 'up' : 'down',
            responseTime,
            details: {
              issuer: cert.issuer?.O,
              validFrom: cert.valid_from,
              validTo: cert.valid_to,
              daysUntilExpiry,
              cn: cert.subject?.CN
            }
          } as any)
        } else {
          resolve({
            type: 'ssl',
            status: 'down',
            responseTime,
            error: 'No valid certificate found'
          } as any)
        }
      })

      request.on('error', (error: Error) => {
        const responseTime = Date.now() - startTime
        resolve({
          type: 'ssl',
          status: 'down',
          responseTime,
          error: error.message
        } as any)
      })

      request.setTimeout(5000, () => {
        request.destroy()
        const responseTime = Date.now() - startTime
        resolve({
          type: 'ssl',
          status: 'down',
          responseTime,
          error: 'SSL check timeout'
        } as any)
      })
    })
  } catch (error) {
    return {
      type: 'ssl',
      status: 'down',
      responseTime: Date.now() - startTime,
      error: error instanceof Error ? error.message : 'SSL check failed'
    } as any
  }
}

// HTTP Status Check
export async function performHTTPCheck(url: string): Promise<Omit<CheckResult, 'timestamp'>> {
  const startTime = Date.now()
  
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000)

    const response = await fetch(url, {
      method: 'HEAD',
      signal: controller.signal,
      headers: {
        'User-Agent': 'WebMonitor/1.0 Checker'
      }
    })

    clearTimeout(timeoutId)
    const responseTime = Date.now() - startTime

    return {
      type: 'http',
      status: response.status >= 200 && response.status < 400 ? 'up' : 'down',
      statusCode: response.status,
      responseTime,
      details: {
        statusText: response.statusText,
        headers: {
          'content-type': response.headers.get('content-type'),
          'content-length': response.headers.get('content-length')
        }
      }
    } as any
  } catch (error) {
    const responseTime = Date.now() - startTime
    let errorMessage = 'Unknown error'
    
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        errorMessage = 'Request timeout (10s)'
      } else {
        errorMessage = error.message
      }
    }

    return {
      type: 'http',
      status: 'down',
      responseTime,
      error: errorMessage
    } as any
  }
}

// Ping Check (using simple HTTP GET)
export async function performPingCheck(url: string): Promise<Omit<CheckResult, 'timestamp'>> {
  const startTime = Date.now()
  
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000)

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'WebMonitor/1.0 Ping'
      }
    })

    clearTimeout(timeoutId)
    const responseTime = Date.now() - startTime

    return {
      type: 'ping',
      status: response.ok ? 'up' : 'down',
      responseTime,
      details: {
        statusCode: response.status
      }
    } as any
  } catch (error) {
    const responseTime = Date.now() - startTime
    return {
      type: 'ping',
      status: 'down',
      responseTime,
      error: error instanceof Error ? error.message : 'Ping failed'
    } as any
  }
}

// Run all checks
export async function runAllChecks(url: string): Promise<Array<{
  type: 'http' | 'dns' | 'ssl' | 'ping'
  status: 'up' | 'down'
  responseTime?: number
  statusCode?: number
  error?: string
  details?: Record<string, any>
  timestamp: Date
}>> {
  try {
    const urlObj = new URL(url)
    const hostname = urlObj.hostname
    const isHttps = urlObj.protocol === 'https:'
    
    const checks = await Promise.all([
      performHTTPCheck(url),
      performDNSCheck(hostname),
      isHttps ? performSSLCheck(url) : null,
      performPingCheck(url)
    ])

    return checks
      .filter((check): check is Omit<CheckResult, 'timestamp'> => check !== null)
      .map(check => ({
        ...check,
        timestamp: new Date()
      }))
  } catch (error) {
    return [{
      type: 'http',
      status: 'down',
      error: error instanceof Error ? error.message : 'Failed to run checks',
      timestamp: new Date()
    } as any]
  }
}
