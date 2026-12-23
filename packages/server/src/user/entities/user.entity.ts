import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { USERNAME_UNIQUE_INDEX } from '../user.constants';

@Index(USERNAME_UNIQUE_INDEX, ['username'], { unique: true })
@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number = 0;
  @Column()
  username: string = '';
  @Column()
  head_img: string = '';
  @Column()
  phone: string = '';
  @Column()
  password: string = '';
  @Column()
  open_id: string = '';
  @Column()
  email: string = '';
}
