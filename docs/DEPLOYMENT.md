# Deployment Guide for Silas Anderson's Website

## 🌐 Live Website

- **Address**: <https://silasanderson.us> ✅ **ACTIVE**

## 🚀 Quick Deployment

A merge to `main` deploys by itself once its checks pass. To deploy from your
own computer, run `npm install`, sign in once with `npx cf auth login`, and use
one of these.

### Option 1: Using Deploy Scripts

**Windows:**

```cmd
scripts\deploy.bat
```

**Unix/Linux/Mac:**

```bash
./scripts/deploy.sh
```

### Option 2: Manual Command

```bash
npx cf deploy . --dry-run   # checks everything and sends nothing
npm run deploy
```

## 🔧 How It Is Hosted

A Cloudflare Worker (a small program on Cloudflare) named `silas-site` serves
the files. No server code runs, so there is nothing to bill: Cloudflare serves
files like these for free.

- `cloudflare.config.ts` has the Worker's name and the address. A deploy points
  `silasanderson.us` at the Worker and sets up HTTPS by itself.
- `.assetsignore` lists the files that go live. **Add a new page, script or
  picture there**, or it won't be on the site.
- `_headers` sets the response headers.

### Going back to Cloudflare Pages

The site was on Cloudflare Pages, as `silas-anderson`, which `cf` can't deploy.
That project still has the last version from before the move. To use it again,
remove `silasanderson.us` under the Worker's **Domains** in the Cloudflare
dashboard, then set it up under the Pages project's **Custom domains**.

## 📁 Project Structure

```
silas/
├── index.html          # Main website file
├── script.js           # All JavaScript functionality
├── styles.css          # Complete styling
├── sw.js               # Keeps the site working offline
├── cloudflare.config.ts # Worker name and address
├── .assetsignore       # Which files go live
├── _headers            # Response headers
├── scripts/deploy.sh   # Unix deployment script
├── scripts/deploy.bat  # Windows deployment script
├── README.md           # Project documentation
├── docs/USER_GUIDE.md  # User instructions
└── docs/DEPLOYMENT.md  # This file
```

## 🔄 Development Workflow

1. **Make changes** to HTML, CSS, or JavaScript files
2. **Test locally** by opening `index.html` in browser
3. **Deploy** using one of the methods above
4. **Verify** changes at <https://silasanderson.us>

## 🛠️ Troubleshooting

### Common Issues

**Deployment fails:**

- Check if you're logged in: `npx cf auth whoami`
- Re-authenticate: `npx cf auth login --force`

**Custom domain not working:**

- Verify DNS records are properly configured
- Check SSL certificate status in Cloudflare dashboard
- Allow up to 24 hours for DNS propagation

**Files not updating:**

- Clear browser cache (Ctrl+F5 or Cmd+Shift+R)
- Check deployment logs for errors

## 📊 Performance Features

Cloudflare automatically provides:

- **Global CDN** - Fast loading worldwide
- **Automatic HTTPS** - Secure connections
- **Test copies** - `npx cf previews deploy .` puts one on its own address
- **Analytics** - Track website performance
- **DDoS protection** - Built-in security

## 🔒 Security Notes

- **Password protection** is handled client-side (localStorage)
- **Data persistence** uses browser LocalStorage only
- **No server-side** data processing or storage
- **HTTPS enforced** on custom domain

---

💡 **Need help?** Check the
[cf documentation](https://developers.cloudflare.com/cf/)
