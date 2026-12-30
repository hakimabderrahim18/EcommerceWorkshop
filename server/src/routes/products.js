import { Router } from 'express';
import Product from '../models/Product.js';
import { requireAdmin } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

function fileToDataUrl(file) {
  const base64 = file.buffer.toString('base64');
  return `data:${file.mimetype};base64,${base64}`;
}

// GET /api/products (public : uniquement actifs, avec recherche & catégorie)
router.get('/', async (req, res) => {
  try {
    const { search = '', category = '' } = req.query;
    const filter = { active: true };

    if (category && category !== 'Toutes') {
      filter.category = category;
    }
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
    }

    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors du chargement des produits.', error: err.message });
  }
});

// GET /api/products/admin (admin : tous les produits)
router.get('/admin', requireAdmin, async (_req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.', error: err.message });
  }
});

// POST /api/products (admin : créer directement sans Cloudinary)
router.post('/', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, description, price, category, stock, active, imageUrl } = req.body;

    if (!name || !description || !price || !category) {
      return res.status(400).json({ message: 'Veuillez remplir tous les champs obligatoires.' });
    }

    let finalImageUrl = imageUrl ? String(imageUrl).trim() : '';
    if (req.file) {
      finalImageUrl = fileToDataUrl(req.file);
    }

    if (!finalImageUrl) {
      return res.status(400).json({ message: 'Veuillez sélectionner une image ou coller un lien image.' });
    }

    const numPrice = Number(price);
    const numStock = Number(stock ?? 0);
    if (Number.isNaN(numPrice) || numPrice <= 0) {
      return res.status(400).json({ message: 'Le prix doit être supérieur à 0 DA.' });
    }
    if (Number.isNaN(numStock) || numStock < 0) {
      return res.status(400).json({ message: 'Le stock ne peut pas être négatif.' });
    }

    const product = await Product.create({
      name: name.trim(),
      description: description.trim(),
      price: Math.round(numPrice),
      category: category.trim(),
      stock: Math.floor(numStock),
      imageUrl: finalImageUrl,
      imagePublicId: '',
      active: active !== 'false' && active !== false,
    });

    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de la création du produit.', error: err.message });
  }
});

// PUT /api/products/:id (admin : modifier produit)
router.put('/:id', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Produit introuvable.' });
    }

    const { name, description, price, category, stock, active, imageUrl } = req.body;

    if (name !== undefined) product.name = name.trim();
    if (description !== undefined) product.description = description.trim();
    if (category !== undefined) product.category = category.trim();

    if (price !== undefined) {
      const numPrice = Number(price);
      if (Number.isNaN(numPrice) || numPrice <= 0) {
        return res.status(400).json({ message: 'Le prix doit être supérieur à 0 DA.' });
      }
      product.price = Math.round(numPrice);
    }

    if (stock !== undefined) {
      const numStock = Number(stock);
      if (Number.isNaN(numStock) || numStock < 0) {
        return res.status(400).json({ message: 'Le stock ne peut pas être négatif.' });
      }
      product.stock = Math.floor(numStock);
    }

    if (active !== undefined) {
      product.active = active === true || active === 'true';
    }

    if (req.file) {
      product.imageUrl = fileToDataUrl(req.file);
    } else if (imageUrl && String(imageUrl).trim()) {
      product.imageUrl = String(imageUrl).trim();
    }

    await product.save();
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de la modification du produit.', error: err.message });
  }
});

// DELETE /api/products/:id (admin : supprimer produit)
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Produit introuvable.' });
    }
    res.json({ message: 'Produit supprimé.' });
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de la suppression.', error: err.message });
  }
});

export default router;
