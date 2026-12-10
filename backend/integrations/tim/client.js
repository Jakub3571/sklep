async function graphqlRequest(query, variables, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["X-Api-Token"] = token;
  const res = await fetch(process.env.TIM_API_URL, {
    method: "POST",
    headers: headers,
    body: JSON.stringify({ query: query, variables: variables || {} })
  });
  if (!res.ok) throw new Error("TIM API zwróciło HTTP " + res.status);
  const json = await res.json();
  if (json.errors && json.errors.length) {
    throw new Error("GraphQL: " + json.errors.map(function (e) { return e.message; }).join("; "));
  }
  return json.data;
}

module.exports = { graphqlRequest };