import { ConflictException, Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import * as bcrypt from 'bcrypt'
import { Repository } from 'typeorm'

import { User } from './entities'
import { CreateUserData } from './interfaces'

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email },
    })
  }

  async findById(id: number): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id },
    })
  }

  async create(userData: CreateUserData): Promise<User> {
    const existingUser = await this.findByEmail(userData.email)

    if (existingUser) {
      throw new ConflictException('User with this email already exists')
    }

    const hashedPassword = await bcrypt.hash(userData.password, 10)

    const user = this.userRepository.create({
      email: userData.email,
      password: hashedPassword,
      username: userData.username,
    })

    return this.userRepository.save(user)
  }
}
