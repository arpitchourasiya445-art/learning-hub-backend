function compilePath(pathname) {
  const parts = pathname.split("/").filter(Boolean);
  const keys = [];
  const pattern = parts
    .map((part) => {
      if (part.startsWith(":")) {
        keys.push(part.slice(1));
        return "([^/]+)";
      }
      return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("/");

  return {
    keys,
    regex: new RegExp(`^/${pattern}$`),
  };
}

export function createRouter() {
  const routes = [];

  function register(method, pathname, handler) {
    const compiled = compilePath(pathname);
    routes.push({
      method,
      pathname,
      handler,
      ...compiled,
    });
  }

  function match(method, pathname) {
    for (const route of routes) {
      if (route.method !== method) continue;
      const result = pathname.match(route.regex);
      if (!result) continue;

      const params = {};
      route.keys.forEach((key, index) => {
        params[key] = decodeURIComponent(result[index + 1]);
      });

      return {
        handler: route.handler,
        params,
      };
    }

    return null;
  }

  return {
    register,
    get: (pathname, handler) => register("GET", pathname, handler),
    post: (pathname, handler) => register("POST", pathname, handler),
    put: (pathname, handler) => register("PUT", pathname, handler),
    delete: (pathname, handler) => register("DELETE", pathname, handler),
    match,
  };
}
