const express = require('express');
const router = express.Router();
const MenuItem = require('../models/MenuItem');

// GET all menu items (with optional category filter)
router.get('/', async (req, res) => {
  try {
    const { category, veg, search } = req.query;
    const filter = { isAvailable: true };

    if (category && category !== 'All') filter.category = category;
    if (veg === 'true') filter.isVeg = true;
    if (search) filter.name = { $regex: search, $options: 'i' };

    const items = await MenuItem.find(filter).sort({ isBestseller: -1, category: 1, name: 1 });
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET menu categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await MenuItem.distinct('category', { isAvailable: true });
    res.json({ success: true, data: categories });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST seed menu items (for initial setup)
router.post('/seed', async (req, res) => {
  try {
    const count = await MenuItem.countDocuments();
    if (count > 0) {
      return res.json({ success: true, message: `Menu already has ${count} items`, data: { count } });
    }

    const menuItems = [
      // Starters
      { name: 'Paneer Tikka', description: 'Marinated cottage cheese grilled in tandoor with bell peppers', price: 249, category: 'Starters', isVeg: true, rating: 4.5, preparationTime: '15-20 min', isBestseller: true, image: '🧀' },
      { name: 'Chicken Seekh Kebab', description: 'Minced chicken skewers with aromatic spices, charcoal grilled', price: 299, category: 'Starters', isVeg: false, rating: 4.6, preparationTime: '20-25 min', isBestseller: true, image: '🍢' },
      { name: 'Veg Spring Rolls', description: 'Crispy rolls stuffed with mixed vegetables and glass noodles', price: 179, category: 'Starters', isVeg: true, rating: 4.2, preparationTime: '15-20 min', image: '🥟' },
      { name: 'Chicken Lollipop', description: 'Spicy chicken winglets marinated in indo-chinese sauce', price: 279, category: 'Starters', isVeg: false, rating: 4.4, preparationTime: '20-25 min', image: '🍗' },
      { name: 'Hara Bhara Kebab', description: 'Green veggie patties with spinach, peas and mint chutney', price: 199, category: 'Starters', isVeg: true, rating: 4.3, preparationTime: '15-20 min', image: '🥬' },

      // Burgers
      { name: 'Classic Chicken Burger', description: 'Juicy chicken patty with lettuce, cheese and signature sauce', price: 199, category: 'Burgers', isVeg: false, rating: 4.5, preparationTime: '15-20 min', isBestseller: true, image: '🍔' },
      { name: 'Spicy Paneer Burger', description: 'Crispy paneer patty with jalapeños and spicy mayo', price: 179, category: 'Burgers', isVeg: true, rating: 4.3, preparationTime: '15-20 min', image: '🍔' },
      { name: 'Double Decker Burger', description: 'Two patties stacked with double cheese and caramelized onions', price: 299, category: 'Burgers', isVeg: false, rating: 4.7, preparationTime: '20-25 min', isBestseller: true, image: '🍔' },
      { name: 'Veg Supreme Burger', description: 'Loaded with crispy veggies, mushrooms and cheddar cheese', price: 219, category: 'Burgers', isVeg: true, rating: 4.4, preparationTime: '15-20 min', image: '🍔' },

      // Pizza
      { name: 'Margherita Pizza', description: 'Classic pizza with fresh mozzarella, tomatoes and basil', price: 249, category: 'Pizza', isVeg: true, rating: 4.4, preparationTime: '20-25 min', isBestseller: true, image: '🍕' },
      { name: 'Chicken Tikka Pizza', description: 'Tandoori chicken, onions, peppers on a garlic cheese base', price: 349, category: 'Pizza', isVeg: false, rating: 4.6, preparationTime: '25-30 min', isBestseller: true, image: '🍕' },
      { name: 'Farmhouse Pizza', description: 'Loaded with onion, capsicum, mushroom, corn and olives', price: 279, category: 'Pizza', isVeg: true, rating: 4.3, preparationTime: '20-25 min', image: '🍕' },
      { name: 'BBQ Chicken Pizza', description: 'Smoky BBQ sauce, shredded chicken and red onions', price: 379, category: 'Pizza', isVeg: false, rating: 4.5, preparationTime: '25-30 min', image: '🍕' },

      // Biryani
      { name: 'Hyderabadi Chicken Biryani', description: 'Aromatic basmati rice layered with spiced chicken, saffron and fried onions', price: 299, category: 'Biryani', isVeg: false, rating: 4.8, preparationTime: '30-40 min', isBestseller: true, image: '🍚' },
      { name: 'Veg Dum Biryani', description: 'Fragrant rice with seasonal vegetables, paneer and whole spices', price: 249, category: 'Biryani', isVeg: true, rating: 4.4, preparationTime: '30-35 min', image: '🍚' },
      { name: 'Mutton Biryani', description: 'Slow-cooked mutton pieces with aged basmati and secret masala', price: 399, category: 'Biryani', isVeg: false, rating: 4.7, preparationTime: '40-50 min', isBestseller: true, image: '🍚' },
      { name: 'Egg Biryani', description: 'Flavorful rice with boiled eggs and aromatic spices', price: 229, category: 'Biryani', isVeg: false, rating: 4.3, preparationTime: '25-30 min', image: '🥚' },

      // Main Course
      { name: 'Butter Chicken', description: 'Tender chicken in rich tomato-butter gravy with cream finish', price: 329, category: 'Main Course', isVeg: false, rating: 4.8, preparationTime: '25-30 min', isBestseller: true, image: '🍛' },
      { name: 'Dal Makhani', description: 'Slow-cooked black lentils in creamy buttery gravy', price: 229, category: 'Main Course', isVeg: true, rating: 4.6, preparationTime: '25-30 min', isBestseller: true, image: '🍲' },
      { name: 'Palak Paneer', description: 'Cottage cheese cubes in creamy spinach gravy with spices', price: 249, category: 'Main Course', isVeg: true, rating: 4.5, preparationTime: '20-25 min', image: '🥘' },
      { name: 'Chicken Kadhai', description: 'Chicken cooked with bell peppers, tomatoes in kadhai masala', price: 319, category: 'Main Course', isVeg: false, rating: 4.5, preparationTime: '25-30 min', image: '🍛' },
      { name: 'Shahi Paneer', description: 'Paneer in rich cashew-cream gravy with aromatic spices', price: 269, category: 'Main Course', isVeg: true, rating: 4.4, preparationTime: '20-25 min', image: '🥘' },

      // Chinese
      { name: 'Veg Hakka Noodles', description: 'Stir-fried noodles with julienned vegetables and soy sauce', price: 189, category: 'Chinese', isVeg: true, rating: 4.3, preparationTime: '15-20 min', image: '🍜' },
      { name: 'Chicken Fried Rice', description: 'Wok-tossed rice with chicken, egg and mixed vegetables', price: 219, category: 'Chinese', isVeg: false, rating: 4.4, preparationTime: '15-20 min', image: '🍚' },
      { name: 'Manchurian (Dry)', description: 'Crispy veggie balls tossed in spicy manchurian sauce', price: 199, category: 'Chinese', isVeg: true, rating: 4.5, preparationTime: '15-20 min', isBestseller: true, image: '🥢' },
      { name: 'Chilli Chicken', description: 'Crispy chicken tossed with green chillies and soy glaze', price: 269, category: 'Chinese', isVeg: false, rating: 4.6, preparationTime: '20-25 min', isBestseller: true, image: '🌶️' },

      // Rolls
      { name: 'Chicken Kathi Roll', description: 'Juicy chicken wrapped in flaky paratha with onions and chutney', price: 169, category: 'Rolls', isVeg: false, rating: 4.5, preparationTime: '15-20 min', isBestseller: true, image: '🌯' },
      { name: 'Paneer Tikka Roll', description: 'Grilled paneer with bell peppers wrapped in roomali roti', price: 149, category: 'Rolls', isVeg: true, rating: 4.3, preparationTime: '15-20 min', image: '🌯' },
      { name: 'Egg Roll', description: 'Egg omelette with onions and green chutney in paratha wrap', price: 129, category: 'Rolls', isVeg: false, rating: 4.2, preparationTime: '10-15 min', image: '🌯' },

      // Thali
      { name: 'North Indian Thali', description: 'Dal, paneer, 2 rotis, rice, raita, papad and dessert', price: 299, category: 'Thali', isVeg: true, rating: 4.6, preparationTime: '25-30 min', isBestseller: true, image: '🍽️' },
      { name: 'Non-Veg Thali', description: 'Chicken curry, dal, 2 rotis, rice, raita, papad and dessert', price: 379, category: 'Thali', isVeg: false, rating: 4.7, preparationTime: '30-35 min', isBestseller: true, image: '🍽️' },
      { name: 'South Indian Thali', description: 'Sambhar, rasam, poriyal, curd rice, appalam and payasam', price: 279, category: 'Thali', isVeg: true, rating: 4.5, preparationTime: '25-30 min', image: '🍽️' },

      // Desserts
      { name: 'Gulab Jamun (2 pcs)', description: 'Soft milk dumplings soaked in rose-flavored sugar syrup', price: 99, category: 'Desserts', isVeg: true, rating: 4.5, preparationTime: '5-10 min', isBestseller: true, image: '🍮' },
      { name: 'Chocolate Brownie', description: 'Warm fudgy brownie served with vanilla ice cream', price: 179, category: 'Desserts', isVeg: true, rating: 4.7, preparationTime: '10-15 min', isBestseller: true, image: '🍫' },
      { name: 'Rasmalai', description: 'Soft paneer discs in chilled sweetened saffron milk', price: 129, category: 'Desserts', isVeg: true, rating: 4.4, preparationTime: '5-10 min', image: '🍨' },
      { name: 'Ice Cream Sundae', description: 'Three scoops with hot fudge, nuts and whipped cream', price: 199, category: 'Desserts', isVeg: true, rating: 4.3, preparationTime: '5-10 min', image: '🍨' },

      // Beverages
      { name: 'Masala Chai', description: 'Traditional Indian tea with aromatic spices and milk', price: 49, category: 'Beverages', isVeg: true, rating: 4.6, preparationTime: '5-10 min', image: '☕' },
      { name: 'Cold Coffee', description: 'Chilled blended coffee with ice cream and chocolate drizzle', price: 149, category: 'Beverages', isVeg: true, rating: 4.5, preparationTime: '5-10 min', isBestseller: true, image: '🥤' },
      { name: 'Mango Lassi', description: 'Thick yogurt smoothie blended with fresh mango pulp', price: 129, category: 'Beverages', isVeg: true, rating: 4.4, preparationTime: '5-10 min', image: '🥭' },
      { name: 'Fresh Lime Soda', description: 'Refreshing lime juice with soda, sugar and a pinch of salt', price: 79, category: 'Beverages', isVeg: true, rating: 4.2, preparationTime: '5 min', image: '🍋' },
      { name: 'Mojito (Virgin)', description: 'Fresh mint and lime with soda and a hint of sugar', price: 139, category: 'Beverages', isVeg: true, rating: 4.3, preparationTime: '5-10 min', image: '🍹' }
    ];

    await MenuItem.insertMany(menuItems);
    res.status(201).json({ success: true, message: `Seeded ${menuItems.length} menu items!`, data: { count: menuItems.length } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
