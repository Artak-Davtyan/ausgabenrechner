export interface TokenResponse {
  token: string
  tokenType: string
  expiresAt: string
}

export interface Me {
  id: number
  email: string
}

export interface Credentials {
  email: string
  password: string
}
