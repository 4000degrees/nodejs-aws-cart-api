import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CartEntity } from './cart.entity';
import { Product } from '../cart/models';

@Entity('cart_items')
@Index(['cart_id', 'product_id'], { unique: true })
export class CartItemEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  cart_id: string;

  @Column({ nullable: false })
  product_id: string;

  @Column({ type: 'integer', default: 0 })
  count: number;

  @Column({ type: 'jsonb', nullable: true })
  product: Product;

  @ManyToOne(() => CartEntity, (cart) => cart.items, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  @JoinColumn({ name: 'cart_id' })
  cart: CartEntity;
}
