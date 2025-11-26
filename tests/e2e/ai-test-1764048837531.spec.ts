import { test, expect } from "@playwright/test";
import { PageObject } from "../pageObjects/page";

let po: PageObject;
const BASE_URL = "https://automationexercise.com/";

// Clean slate for test
test.beforeEach(async ({ page, context }) => {
  await context.clearCookies();

  await page.goto(BASE_URL);
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  await page.reload();

  po = new PageObject(page);
});

// 2.1 - Happy path: GET /api/products returns valid product list
test("GET /api/products returns valid product list", async ({ request }) => {
  const response = await request.get("https://automationexercise.com/api/products");
  expect(response.status()).toBe(200);

  const contentType = response.headers()["content-type"] || "";
  expect(contentType).toMatch(/application\/json|text\/html/);

  const json = await response.json();
  expect(json).toBeDefined();
  expect(typeof json).toBe("object");
  expect(Array.isArray(json.products)).toBe(true);
  expect(json.products.length).toBeGreaterThan(0);

  for (const product of json.products) {
    expect(typeof product.id).toBe("number");
    expect(typeof product.name).toBe("string");
    expect(typeof product.price).toBe("string");
    expect(typeof product.brand).toBe("string");
    expect(product.category).toBeDefined();
    expect(typeof product.category.category).toBe("string");
    expect(product.category.usertype).toBeDefined();
    expect(typeof product.category.usertype.usertype).toBe("string");
  }
});

// 2.2 - Edge case: POST /api/checkout with empty cart returns validation error
test("POST /api/checkout with empty cart returns validation error", async ({ request }) => {
  const emptyCartPayload = {
    cartItems: [],
    userDetails: {
      name: "Test User",
      email: "testuser@example.com",
      address: "123 Test St",
      paymentMethod: "credit_card",
    },
  };

  const response = await request.post("https://automationexercise.com/api/checkout", {
    data: emptyCartPayload,
  });

  expect(response.status()).toBe(400);

  const json = await response.json();
  expect(json).toBeDefined();
  expect(typeof json).toBe("object");
  expect(json.error).toBeDefined();
  expect(typeof json.error).toBe("string");
  expect(json.error.toLowerCase()).toContain("cart");
});

// 2.3 - Failure path: GET /api/orders/{id} with invalid order id returns 404
test("GET /api/orders/{id} with invalid order id returns 404", async ({ request }) => {
  const invalidOrderId = 999999999;

  const response = await request.get(`https://automationexercise.com/api/orders/${invalidOrderId}`);

  expect(response.status()).toBe(404);

  const json = await response.json();
  expect(json).toBeDefined();
  expect(typeof json).toBe("object");
  expect(json.error).toBeDefined();
  expect(typeof json.error).toBe("string");
  expect(json.error.toLowerCase()).toContain("not found");
});