# Getting Neon Connection String

Looking at your screenshot, follow these steps:

1. **Click on "Postgres database"** in the left sidebar (under "Service")

2. You'll see a page with connection details

3. Look for a section that says **"Connection string"** or **"Connection details"**

4. You should see a dropdown or tabs with options like:
   - Pooled connection
   - Direct connection
   - Connection string

5. **Choose "Pooled connection"** (recommended for Prisma)

6. Copy the full connection string that looks like:
   ```
   postgresql://my-neon-project_owner:XXXXXXXXXXXX@ep-something-something-123456.us-east-1.aws.neon.tech/my-neon-project?sslmode=require
   ```

7. Send it to me (you can mask the password if you want, I'll just need to see the format)

## Alternative: I'll guide you step by step

If you don't see the connection string immediately:
- Take another screenshot of what you see after clicking "Postgres database"
- I'll tell you exactly where to click next
