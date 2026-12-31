export interface TokenDTO {
  accessToken: string;
  username?: string;
}

export interface UserDTO {
  email: string;
  password: string;
  username: string;
}

export interface LoginDTO {
  username: string;
  password: string;
}