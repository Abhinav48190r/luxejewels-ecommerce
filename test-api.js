import http from 'http';

const BASE_URL = 'http://localhost:5000';

function makeRequest(method, path, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

async function testAPI() {
  console.log('==========================================');
  console.log('TESTING JEWELRY E-COMMERCE API');
  console.log('==========================================\n');

  // 1. Health Check
  console.log('1. Health Check');
  const health = await makeRequest('GET', '/health');
  console.log(JSON.stringify(health.data, null, 2));
  console.log('\n');

  // 2. Get All Products
  console.log('2. Get All Products');
  const products = await makeRequest('GET', '/api/products');
  console.log(`Status: ${products.status}`);
  console.log(`Total Products: ${products.data.meta?.total || products.data.data?.length || 0}`);
  if (products.data.data) {
    console.log(`First Product: ${products.data.data[0]?.name || 'N/A'}`);
  }
  console.log('\n');

  // 3. Get Featured Products
  console.log('3. Get Featured Products');
  const featured = await makeRequest('GET', '/api/products/featured');
  console.log(`Featured Products: ${featured.data.data?.length || 0}`);
  console.log('\n');

  // 4. Get Categories
  console.log('4. Get Categories');
  const categories = await makeRequest('GET', '/api/categories');
  console.log(`Categories: ${categories.data.data?.length || 0}`);
  if (categories.data.data) {
    categories.data.data.forEach(cat => console.log(`  - ${cat.name}`));
  }
  console.log('\n');

  // 5. Get Collections
  console.log('5. Get Collections');
  const collections = await makeRequest('GET', '/api/collections');
  console.log(`Collections: ${collections.data.data?.length || 0}`);
  if (collections.data.data) {
    collections.data.data.forEach(col => console.log(`  - ${col.name}`));
  }
  console.log('\n');

  // 6. Login as Admin
  console.log('6. Login as Admin');
  const loginResponse = await makeRequest('POST', '/api/auth/admin/login', {
    email: 'admin@luxejewels.com',
    password: 'admin123'
  });
  console.log(`Status: ${loginResponse.status}`);
  
  let token = null;
  if (loginResponse.data.success) {
    token = loginResponse.data.data.token;
    console.log(`Login Successful! Token: ${token.substring(0, 20)}...`);
  } else {
    console.log(`Login Failed: ${loginResponse.data.message}`);
  }
  console.log('\n');

  // 7. Get Current User (Authenticated)
  if (token) {
    console.log('7. Get Current User (Authenticated)');
    const me = await makeRequest('GET', '/api/auth/me', null, token);
    console.log(`User: ${me.data.data?.name} (${me.data.data?.role})`);
    console.log('\n');

    // 8. Add to Cart
    console.log('8. Add to Cart');
    const productId = products.data.data?.[0]?.id;
    if (productId) {
      const cartAdd = await makeRequest('POST', '/api/cart/add', {
        productId: productId,
        quantity: 1
      }, token);
      console.log(`Add to Cart Status: ${cartAdd.status}`);
      console.log(`Message: ${cartAdd.data.message}`);
      console.log('\n');

      // 9. Get Cart
      console.log('9. Get Cart');
      const cart = await makeRequest('GET', '/api/cart', null, token);
      console.log(`Cart Items: ${cart.data.data?.items?.length || 0}`);
      console.log(`Cart Subtotal: $${cart.data.data?.subtotal || 0}`);
      console.log('\n');

      // 10. Add to Wishlist
      console.log('10. Add to Wishlist');
      const wishlistAdd = await makeRequest('POST', '/api/wishlist/add', {
        productId: productId
      }, token);
      console.log(`Add to Wishlist Status: ${wishlistAdd.status}`);
      console.log('\n');

      // 11. Get Wishlist
      console.log('11. Get Wishlist');
      const wishlist = await makeRequest('GET', '/api/wishlist', null, token);
      console.log(`Wishlist Items: ${wishlist.data.data?.length || 0}`);
      console.log('\n');
    }
  }

  // 12. Get Product by Slug
  console.log('12. Get Product by Slug');
  const productSlug = products.data.data?.[0]?.slug;
  if (productSlug) {
    const productDetail = await makeRequest('GET', `/api/products/${productSlug}`);
    console.log(`Product: ${productDetail.data.data?.name}`);
    console.log(`Price: $${productDetail.data.data?.basePrice}`);
    console.log(`Variants: ${productDetail.data.data?.variants?.length || 0}`);
    console.log(`Images: ${productDetail.data.data?.images?.length || 0}`);
  }
  console.log('\n');

  console.log('==========================================');
  console.log('API TESTING COMPLETE!');
  console.log('==========================================');
}

testAPI().catch(console.error);
