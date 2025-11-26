import { test, expect } from "@playwright/test";

// 1.1
test("Products list returns 200 and a valid payload", async ({ request }) => {
  // TO DO: Confirm these categories via contract (?)
  const allowedCategories = [
    "Tops",
    "Jeans",
    "Dress",
    "Saree",
    "Tshirts",
    "Tops & Shirts",
  ];

  const response = await request.get(
    "https://automationexercise.com/api/productsList"
  );

  expect(response.status()).toBe(200);

  // TO DO: Confirm expected response type, this is ONLY temp logging for debug of flakey response
  const contentType = response.headers()["content-type"] || "";
  console.log("Status:", response.status(), "Content-Type:", contentType);

  const body = await response.json();
  const { responseCode, products } = body;

  expect(responseCode).toBe(200);

  // Validate response shape and data types. Again, contract (?)
  expect(Array.isArray(products)).toBe(true);
  expect(products.length).toEqual(34);

  for (const p of products) {
    expect(typeof p.id).toBe("number");
    expect(typeof p.name).toBe("string");
    expect(typeof p.price).toBe("string");
    expect(typeof p.brand).toBe("string");

    expect(p.category).toBeDefined();
    expect(typeof p.category.category).toBe("string");
    expect(p.category.usertype).toBeDefined();
    expect(typeof p.category.usertype.usertype).toBe("string");

    // All response categories are in the list of approved categories
    const category = p.category.category;
    expect(allowedCategories.includes(category)).toBe(true);
  }

});

// 1.2
test("GET requests succeed", async ({ request }) => {
  // productsList
  let response = await request.get(
    "https://automationexercise.com/api/productsList"
  );
  expect(response.status()).toBe(200);
  let body = await response.json();
  expect(body.responseCode).toBe(200);

  // brandsList
  // TO DO: We need to validate response shape and allowed brands the same as test 1.1
  response = await request.get(
    "https://automationexercise.com/api/brandsList"
  );
  expect(response.status()).toBe(200);
  body = await response.json();
  expect(body.responseCode).toBe(200);

  // getUserDetailByEmail
  // TO DO: We need to validate response shape and expected data types the same as test 1.1
  response = await request.get(
    "https://automationexercise.com/api/getUserDetailByEmail?email=test@test.com"
  );
  expect(response.status()).toBe(200);
  body = await response.json();
  expect(body.responseCode).toBe(200);
});
