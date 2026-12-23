import jwt from 'jsonwebtoken';
export const accessToken=user=>jwt.sign({sub:user.id,role:user.role},process.env.JWT_ACCESS_SECRET,{expiresIn:`${process.env.ACCESS_TOKEN_MINUTES||15}m`});
export const refreshToken=user=>jwt.sign({sub:user.id,kind:'refresh'},process.env.JWT_REFRESH_SECRET,{expiresIn:`${process.env.REFRESH_TOKEN_DAYS||7}d`});
