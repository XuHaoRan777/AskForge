import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { UploadType } from '@lowcode/share';

@Entity({ name: 'resources' })
export class Resource {
  @PrimaryGeneratedColumn()
  id: number = 0;

  @Column()
  url: string = '';

  @Column()
  account_id: number = 0;

  @Column()
  type: UploadType = 'image';

  @Column()
  name: string = '';
}
