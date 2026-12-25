export const getApiUrl = () => {
  let url = process.env.NEXT_PUBLIC_API_URL || 'https://team-hub-three-alpha.vercel.app/api/v1';
  
  if (url && !url.startsWith('http')) {
    url = `https://${url}`;
  }
  
  return url;
};

export const getSocketUrl = () => {
  let url = process.env.NEXT_PUBLIC_SOCKET_URL || 'https://team-hub-three-alpha.vercel.app';
  
  if (url && !url.startsWith('http')) {
    url = `https://${url}`;
  }
  
  return url;
};
