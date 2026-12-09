/** @type {import('next').NextConfig} */
const nextConfig = {
	outputFileTracingIncludes: {
		// playwright-core carga browsers.json con un require dinámico que el trace no detecta
		"/": ["./node_modules/.pnpm/playwright-core@*/node_modules/playwright-core/browsers.json"],
	},
}

export default nextConfig
