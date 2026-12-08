import jwt, { type SignOptions } from "jsonwebtoken";
import bcrypt from "bcrypt";

export function signToken(
  payload: string | object | Buffer<ArrayBufferLike>,
  secret: string,
  options: SignOptions,
) {
  return jwt.sign(payload, secret, options);
}

export function verifyToken(token: string, secret: string) {
  return jwt.verify(token, secret);
}

export function hashPass(pass: string) {
  const salt = bcrypt.genSaltSync(10);
  const hash = bcrypt.hashSync(pass, salt);
  return hash;
}

export function comparePass(pass: string, hash: string) {
  return bcrypt.compareSync(pass, hash);
}
