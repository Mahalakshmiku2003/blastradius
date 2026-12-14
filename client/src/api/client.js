import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Convert Axios/API error payloads into a consistent Error with a readable message.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error.response?.data;
    let message = 'Unable to reach the server. Please try again.';

    if (data?.message) {
      message = data.message;
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        const details = data.errors.map((e) => `${e.field}: ${e.message}`).join(', ');
        message = `${message} (${details})`;
      }
    } else if (error.message) {
      message = error.message;
    }

    return Promise.reject(new Error(message));
  }
);

export default apiClient;
