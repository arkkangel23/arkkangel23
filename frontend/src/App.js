import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ShoppingCart, User, Menu, X, ChevronDown, ChevronRight, Plus, Minus, Eye, Trash2, Edit, LogOut } from 'lucide-react';
import { Button } from './components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from './components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './components/ui/dialog';
import { Input } from './components/ui/input';
import { Textarea } from './components/ui/textarea';
import { Label } from './components/ui/label';
import { Badge } from './components/ui/badge';
import { Separator } from './components/ui/separator';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from './components/ui/carousel';
import './App.css';

const API_BASE = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

// Header Component
const Header = ({ cartItems, categories, onCategorySelect, onCartOpen }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openCategory, setOpenCategory] = useState(null);

  const renderCategoryTree = (cats, level = 0) => {
    return cats.map(cat => (
      <div key={cat.id} className={`ml-${level * 4}`}>
        <div className="flex items-center justify-between py-2 px-3 hover:bg-amber-50 cursor-pointer rounded-md">
          <span 
            onClick={() => onCategorySelect(cat.id)}
            className="text-amber-800 hover:text-amber-900"
          >
            {cat.name}
          </span>
          {cat.children && cat.children.length > 0 && (
            <ChevronRight 
              className="w-4 h-4 text-amber-600"
              onClick={() => setOpenCategory(openCategory === cat.id ? null : cat.id)}
            />
          )}
        </div>
        {cat.children && cat.children.length > 0 && openCategory === cat.id && (
          <div className="ml-4">
            {renderCategoryTree(cat.children, level + 1)}
          </div>
        )}
      </div>
    ));
  };

  return (
    <header className="bg-gradient-to-r from-amber-100 to-amber-200 shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          {/* Logo and Company Name */}
          <Link to="/" className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-amber-800 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-xl">T</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-amber-900">Talavartería Díaz</h1>
              <p className="text-sm text-amber-700">Productos Artesanales de Cuero</p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <div className="relative group">
              <button className="flex items-center space-x-1 text-amber-800 hover:text-amber-900 font-medium">
                <span>Categorías</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                <div className="p-2 max-h-96 overflow-y-auto">
                  {renderCategoryTree(categories)}
                </div>
              </div>
            </div>
            <Link to="/admin" className="text-amber-800 hover:text-amber-900 font-medium">
              Admin
            </Link>
          </nav>

          {/* Cart Button */}
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              size="sm"
              className="relative border-amber-800 text-amber-800 hover:bg-amber-50"
              onClick={onCartOpen}
            >
              <ShoppingCart className="w-4 h-4 mr-2" />
              Carrito
              {cartItems.length > 0 && (
                <Badge className="absolute -top-2 -right-2 bg-amber-800 text-white">
                  {cartItems.length}
                </Badge>
              )}
            </Button>

            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden text-amber-800"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-amber-300">
            <nav className="space-y-2">
              <div>
                <h3 className="font-semibold text-amber-900 mb-2">Categorías</h3>
                <div className="space-y-1">
                  {renderCategoryTree(categories)}
                </div>
              </div>
              <Separator className="my-4" />
              <Link 
                to="/admin" 
                className="block py-2 px-3 text-amber-800 hover:bg-amber-50 rounded-md"
                onClick={() => setIsMenuOpen(false)}
              >
                Panel de Administración
              </Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

// Product Card Component
const ProductCard = ({ product, onAddToCart, onImageClick }) => {
  return (
    <Card className="h-full hover:shadow-lg transition-shadow duration-300 border-amber-200">
      <CardHeader className="p-0">
        <div className="relative h-48 overflow-hidden rounded-t-lg">
          {product.images && product.images.length > 0 ? (
            <Carousel className="w-full h-full">
              <CarouselContent>
                {product.images.map((image, index) => (
                  <CarouselItem key={index}>
                    <img
                      src={image}
                      alt={`${product.title} ${index + 1}`}
                      className="w-full h-48 object-cover cursor-pointer hover:scale-105 transition-transform duration-300"
                      onClick={() => onImageClick(image)}
                    />
                  </CarouselItem>
                ))}
              </CarouselContent>
              {product.images.length > 1 && (
                <>
                  <CarouselPrevious className="left-2" />
                  <CarouselNext className="right-2" />
                </>
              )}
            </Carousel>
          ) : (
            <div className="w-full h-48 bg-amber-100 flex items-center justify-center">
              <span className="text-amber-600">Sin imagen</span>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <CardTitle className="text-lg text-amber-900 mb-2">{product.title}</CardTitle>
        <p className="text-gray-600 text-sm mb-3 line-clamp-2">{product.description}</p>
        <div className="flex items-center justify-between">
          <span className="text-2xl font-bold text-amber-800">€{product.price}</span>
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Button 
          className="w-full bg-amber-800 hover:bg-amber-900 text-white"
          onClick={() => onAddToCart(product)}
        >
          <Plus className="w-4 h-4 mr-2" />
          Añadir al Carrito
        </Button>
      </CardFooter>
    </Card>
  );
};

// Cart Component
const Cart = ({ isOpen, onClose, cartItems, onUpdateQuantity, onRemoveItem, onWhatsAppSend }) => {
  const total = cartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-end">
      <div className="bg-white w-full max-w-md h-full overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-amber-900">Carrito de Compras</h2>
            <Button variant="ghost" onClick={onClose}>
              <X className="w-6 h-6" />
            </Button>
          </div>

          {cartItems.length === 0 ? (
            <div className="text-center py-8">
              <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">Tu carrito está vacío</p>
            </div>
          ) : (
            <>
              <div className="space-y-4 mb-6">
                {cartItems.map((item) => (
                  <div key={item.product.id} className="flex items-center space-x-4 p-4 border border-amber-200 rounded-lg">
                    <img
                      src={item.product.images[0] || '/placeholder-image.jpg'}
                      alt={item.product.title}
                      className="w-16 h-16 object-cover rounded-md"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-amber-900">{item.product.title}</h3>
                      <p className="text-amber-700">€{item.product.price}</p>
                      <div className="flex items-center space-x-2 mt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onUpdateQuantity(item.product.id, item.quantity - 1)}
                        >
                          <Minus className="w-3 h-3" />
                        </Button>
                        <span className="px-2">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1)}
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onRemoveItem(item.product.id)}
                          className="ml-2 text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-amber-200 pt-4">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-lg font-semibold">Total:</span>
                  <span className="text-2xl font-bold text-amber-800">€{total.toFixed(2)}</span>
                </div>
                <Button
                  className="w-full bg-green-600 hover:bg-green-700 text-white"
                  onClick={onWhatsAppSend}
                >
                  Enviar Pedido por WhatsApp
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// Admin Login Component
const AdminLogin = ({ onLogin }) => {
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE}/api/admin/login`, credentials);
      localStorage.setItem('admin_token', response.data.access_token);
      onLogin(response.data.access_token);
    } catch (error) {
      alert('Credenciales incorrectas');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-100 to-amber-200 flex items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center text-2xl text-amber-900">Admin Login</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="username">Usuario</Label>
              <Input
                id="username"
                type="text"
                value={credentials.username}
                onChange={(e) => setCredentials({...credentials, username: e.target.value})}
                required
              />
            </div>
            <div>
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                value={credentials.password}
                onChange={(e) => setCredentials({...credentials, password: e.target.value})}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

// Admin Panel Component
const AdminPanel = ({ token, onLogout }) => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeTab, setActiveTab] = useState('products');

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API_BASE}/api/products`);
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API_BASE}/api/categories`);
      setCategories(response.data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-2xl font-bold text-amber-900">Panel de Administración</h1>
            <div className="flex items-center space-x-4">
              <Link to="/" className="text-amber-800 hover:text-amber-900">
                Ver Tienda
              </Link>
              <Button variant="ghost" onClick={onLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Cerrar Sesión
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex space-x-1 mb-8">
          <Button
            variant={activeTab === 'products' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('products')}
          >
            Productos
          </Button>
          <Button
            variant={activeTab === 'categories' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('categories')}
          >
            Categorías
          </Button>
        </div>

        {activeTab === 'products' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold">Gestión de Productos</h2>
              <Button className="bg-amber-800 hover:bg-amber-900">
                <Plus className="w-4 h-4 mr-2" />
                Nuevo Producto
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <Card key={product.id}>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-2">{product.title}</h3>
                    <p className="text-gray-600 text-sm mb-2">{product.description}</p>
                    <p className="text-amber-800 font-bold">€{product.price}</p>
                    <div className="flex space-x-2 mt-4">
                      <Button size="sm" variant="outline">
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="outline" className="text-red-600">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'categories' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold">Gestión de Categorías</h2>
              <Button className="bg-amber-800 hover:bg-amber-900">
                <Plus className="w-4 h-4 mr-2" />
                Nueva Categoría
              </Button>
            </div>
            <div className="space-y-2">
              {categories.map((category) => (
                <div key={category.id} className="flex items-center justify-between p-4 bg-white rounded-lg shadow-sm">
                  <div>
                    <span className="font-medium">{category.name}</span>
                    <span className="text-sm text-gray-500 ml-2">Nivel {category.level}</span>
                  </div>
                  <div className="flex space-x-2">
                    <Button size="sm" variant="outline">
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button size="sm" variant="outline" className="text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Home Page Component
const HomePage = ({ products, onAddToCart, onImageClick }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-white">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-amber-800 to-amber-900 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl font-bold mb-6">Talavartería Díaz</h1>
          <p className="text-xl mb-8 opacity-90">
            Productos artesanales de cuero hechos a mano con la mejor calidad
          </p>
          <Button size="lg" className="bg-white text-amber-800 hover:bg-gray-100">
            Explorar Productos
          </Button>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-amber-900 mb-12">
            Productos Destacados
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
                onImageClick={onImageClick}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

// Footer Component
const Footer = () => {
  return (
    <footer className="bg-amber-900 text-white py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="text-xl font-bold mb-4">Talavartería Díaz</h3>
            <p className="text-amber-200">
              Especialistas en productos artesanales de cuero de la más alta calidad.
            </p>
          </div>
          <div>
            <h4 className="text-lg font-semibold mb-4">Enlaces</h4>
            <ul className="space-y-2">
              <li><a href="#" className="text-amber-200 hover:text-white">Política de Privacidad</a></li>
              <li><a href="#" className="text-amber-200 hover:text-white">Términos y Condiciones</a></li>
              <li><a href="#" className="text-amber-200 hover:text-white">Contacto</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-lg font-semibold mb-4">Contacto</h4>
            <p className="text-amber-200">WhatsApp: 666 666 666</p>
            <p className="text-amber-200">Email: info@talavareriadiaz.com</p>
          </div>
        </div>
        <Separator className="my-8 bg-amber-800" />
        <div className="text-center text-amber-200">
          <p>&copy; 2025 Talavartería Díaz. Todos los derechos reservados.</p>
        </div>
      </div>
    </footer>
  );
};

// Main App Component
const App = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cartItems, setCartItems] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [adminToken, setAdminToken] = useState(localStorage.getItem('admin_token'));

  useEffect(() => {
    fetchRandomProducts();
    fetchCategories();
  }, []);

  const fetchRandomProducts = async () => {
    try {
      const response = await axios.get(`${API_BASE}/api/products/random?limit=6`);
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API_BASE}/api/categories/tree`);
      setCategories(response.data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleAddToCart = (product) => {
    setCartItems(prevItems => {
      const existingItem = prevItems.find(item => item.product.id === product.id);
      if (existingItem) {
        return prevItems.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prevItems, { product, quantity: 1 }];
    });
  };

  const handleUpdateCartQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      handleRemoveFromCart(productId);
      return;
    }
    setCartItems(prevItems =>
      prevItems.map(item =>
        item.product.id === productId
          ? { ...item, quantity: newQuantity }
          : item
      )
    );
  };

  const handleRemoveFromCart = (productId) => {
    setCartItems(prevItems => prevItems.filter(item => item.product.id !== productId));
  };

  const handleWhatsAppSend = () => {
    const phoneNumber = "666666666";
    let message = "¡Hola! Me interesan los siguientes productos:\n\n";
    
    cartItems.forEach((item, index) => {
      message += `${index + 1}. ${item.product.title}\n`;
      message += `   Cantidad: ${item.quantity}\n`;
      message += `   Precio: €${item.product.price}\n`;
      message += `   Subtotal: €${(item.product.price * item.quantity).toFixed(2)}\n\n`;
    });
    
    const total = cartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    message += `Total: €${total.toFixed(2)}\n\n`;
    message += "¿Podrían proporcionarme más información?";
    
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
    
    // Clear cart after sending
    setCartItems([]);
    setIsCartOpen(false);
  };

  const handleCategorySelect = async (categoryId) => {
    try {
      const response = await axios.get(`${API_BASE}/api/products?category_id=${categoryId}`);
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products by category:', error);
    }
  };

  const handleAdminLogin = (token) => {
    setAdminToken(token);
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('admin_token');
    setAdminToken(null);
  };

  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/admin" element={
            adminToken ? (
              <AdminPanel token={adminToken} onLogout={handleAdminLogout} />
            ) : (
              <AdminLogin onLogin={handleAdminLogin} />
            )
          } />
          <Route path="/" element={
            <>
              <Header
                cartItems={cartItems}
                categories={categories}
                onCategorySelect={handleCategorySelect}
                onCartOpen={() => setIsCartOpen(true)}
              />
              <HomePage
                products={products}
                onAddToCart={handleAddToCart}
                onImageClick={setSelectedImage}
              />
              <Footer />
              <Cart
                isOpen={isCartOpen}
                onClose={() => setIsCartOpen(false)}
                cartItems={cartItems}
                onUpdateQuantity={handleUpdateCartQuantity}
                onRemoveItem={handleRemoveFromCart}
                onWhatsAppSend={handleWhatsAppSend}
              />
              {selectedImage && (
                <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
                  <DialogContent className="max-w-4xl">
                    <DialogHeader>
                      <DialogTitle>Imagen del Producto</DialogTitle>
                    </DialogHeader>
                    <img
                      src={selectedImage}
                      alt="Producto ampliado"
                      className="w-full h-auto max-h-[70vh] object-contain"
                    />
                  </DialogContent>
                </Dialog>
              )}
            </>
          } />
        </Routes>
      </div>
    </Router>
  );
};

export default App;