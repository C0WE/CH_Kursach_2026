import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength, MaxLength, Matches } from 'class-validator';
import { Transform } from 'class-transformer';

export class LoginDto {
  @ApiProperty()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  @MaxLength(255)
  email: string;
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(72)
  @Matches(/^[\x20-\x7E]+$/, { message: 'Пароль должен содержать печатные латинские символы' })
  password: string;
}
export class RegisterDto extends LoginDto {
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(120) @Matches(/\S/) name: string;
  @ApiProperty({ minLength: 12, maxLength: 72 }) @MinLength(12) password = '';
}
