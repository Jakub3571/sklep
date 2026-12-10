const { graphqlRequest } = require("./client");

const Q_LOGIN = `
  mutation Login($apiUsername: String!, $apiPassword: String!, $webUsername: String!, $webPassword: String!) {
    login(apiUsername: $apiUsername, apiPassword: $apiPassword, webUsername: $webUsername, webPassword: $webPassword) {
      token
    }
  }
`;

let cache = { token: null, at: 0 };

async function getTimToken(forceRefresh) {
  const now = Date.now();
  if (!forceRefresh && cache.token && now - cache.at < 25 * 60 * 1000) {
    return cache.token;
  }
  const data = await graphqlRequest(Q_LOGIN, {
    apiUsername: process.env.TIM_API_USERNAME,
    apiPassword: process.env.TIM_API_PASSWORD,
    webUsername: process.env.TIM_WEB_USERNAME,
    webPassword: process.env.TIM_WEB_PASSWORD
  });
  const token = data && data.login && data.login.token;
  if (!token) throw new Error("TIM login nie zwrócił tokena");
  cache = { token: token, at: now };
  return token;
}

module.exports = { getTimToken };