import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api, { getImageSrc } from "../../api/axios";
import Pagination from "../../components/Pagination";

const CustomerProducts = () => {
  const [products, setProducts] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [company, setCompany] = useState("");
  const [cartMap, setCartMap] = useState({}); // { productId: boxes }
  const [loading, setLoading] = useState(true);

  const fetchProductsAndCart = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 12 });
      if (search.trim()) params.append("search", search.trim());
      if (company) params.append("company", company);

      const [prodRes, cartRes] = await Promise.all([
        api.get(`/products?${params.toString()}`),
        api.get("/customer/cart"),
      ]);

      setProducts(prodRes.data.products);
      setCompanies(prodRes.data.companies || []);
      setPagination(prodRes.data.pagination);

      const map = {};
      (cartRes.data.cart?.items || []).forEach((item) => {
        if (item.product?._id) map[item.product._id] = item.boxes;
      });
      setCartMap(map);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [page, search, company]);

  useEffect(() => {
    fetchProductsAndCart();
  }, [fetchProductsAndCart]);

  const updateCartQty = async (product, nextQty) => {
    const qty = Math.max(0, Math.floor(Number(nextQty) || 0));
    if (qty > product.stock) {
      toast.error(`Only ${product.stock} boxes of ${product.name} in stock`);
      return;
    }

    try {
      const { data } = await api.put("/customer/cart/item", {
        productId: product._id,
        boxes: qty,
      });

      const updated = {};
      (data.cart?.items || []).forEach((item) => {
        if (item.product?._id) updated[item.product._id] = item.boxes;
      });
      setCartMap(updated);
      if (qty === 0) toast.success("Removed from cart");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update cart");
    }
  };

  const totalCartItems = Object.values(cartMap).reduce((sum, n) => sum + n, 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">Order wholesale boxes directly into your cart</p>
        </div>
        <Link to="/customer/cart" className="btn btn-primary">
          View Cart ({totalCartItems} boxes)
        </Link>
      </div>

      {/* Search & Company Filter */}
      <div className="filter-bar">
        <input
          type="text"
          className="form-control"
          placeholder="Search product or company..."
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
        />
        <select
          className="form-control"
          value={company}
          onChange={(e) => {
            setPage(1);
            setCompany(e.target.value);
          }}
        >
          <option value="">All Companies</option>
          {companies.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {(search || company) && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setPage(1);
              setSearch("");
              setCompany("");
            }}
          >
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <div className="empty-state">Loading products...</div>
      ) : products.length === 0 ? (
        <div className="empty-state">No products found.</div>
      ) : (
        <div className="card-grid">
          {products.map((p) => {
            const qtyInCart = cartMap[p._id] || 0;
            const outOfStock = p.stock <= 0;

            return (
              <div className="card" key={p._id}>
                {p.photo ? (
                  <img src={getImageSrc(p.photo)} alt={p.name} className="card-img" />
                ) : (
                  <div className="card-img-placeholder">No Photo</div>
                )}

                <div className="card-title">{p.name}</div>
                <div className="info-row">
                  <span className="info-label">Company</span>
                  <span className="info-value">{p.companyName}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Cost / Box (CPB)</span>
                  <span className="info-value">₹{p.cpb}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Cost / Piece (CPP)</span>
                  <span className="info-value">₹{p.cpp}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Pieces / Box (PPB)</span>
                  <span className="info-value">{p.ppb}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">MRP (1 Piece)</span>
                  <span className="info-value">₹{p.mrp}</span>
                </div>

                <span className={`badge ${outOfStock ? "badge-danger" : "badge-success"}`}>
                  {outOfStock ? "Out of stock" : `${p.stock} boxes available`}
                </span>

                <div style={{ marginTop: 6 }}>
                  {qtyInCart === 0 ? (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ width: "100%" }}
                      disabled={outOfStock}
                      onClick={() => updateCartQty(p, 1)}
                    >
                      {outOfStock ? "Out of Stock" : "+ Add"}
                    </button>
                  ) : (
                    <div className="qty-control" style={{ justifyContent: "space-between" }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => updateCartQty(p, qtyInCart - 1)}
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={p.stock}
                        className="form-control"
                        value={qtyInCart}
                        onChange={(e) => updateCartQty(p, e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={qtyInCart >= p.stock}
                        onClick={() => updateCartQty(p, qtyInCart + 1)}
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination pagination={pagination} onPageChange={setPage} />
    </div>
  );
};

export default CustomerProducts;
