import 'dotenv/config';
import { connectDB } from './config/db.js';
import Product from './models/Product.js';

const SAMPLE_PRODUCTS = [
  {
    name: 'Lampe de bureau en bois massif',
    description: 'Fabriquée à la main dans notre atelier avec bois de noyer huilé et ampoule LED chaude incluse.',
    price: 4800,
    category: 'Luminaire',
    stock: 12,
    imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&q=80',
    active: true,
  },
  {
    name: 'Carnet en cuir véritable cousu main',
    description: 'Couverture en cuir pleine fleur, 160 pages papier épais 120g, fermeture par lanière.',
    price: 2900,
    category: 'Maroquinerie',
    stock: 20,
    imageUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=800&q=80',
    active: true,
  },
  {
    name: 'Plateau de service en olivier',
    description: 'Bois d’olivier algérien sculpté et poncé finement, idéal pour le thé ou la décoration.',
    price: 3500,
    category: 'Décoration',
    stock: 4,
    imageUrl: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=800&q=80',
    active: true,
  },
  {
    name: 'Tasse en céramique émaillée',
    description: 'Tournée à la main au tour de potier, finition grès moucheté, compatible boissons chaudes.',
    price: 1600,
    category: 'Céramique',
    stock: 18,
    imageUrl: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=800&q=80',
    active: true,
  },
];

async function seed() {
  await connectDB();
  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany(SAMPLE_PRODUCTS);
    console.log('4 produits de démonstration insérés.');
  } else {
    console.log(`La base contient déjà ${count} produit(s).`);
  }
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
