export interface AccessTokenPayload {
    sub: string;
}

export interface RefreshTokenPayload {
    sub: string;
    jti: string;
}

export interface AuthUser {
    id: string;
}
