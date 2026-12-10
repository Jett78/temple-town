import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import { hashPassword } from 'better-auth/crypto';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

async function seed() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema });

  try {
    // Seed super admin user in Better Auth user table
    const existingAdmin = await db
      .select()
      .from(schema.user)
      .where(eq(schema.user.email, 'admin@gmail.com'))
      .limit(1);

    if (existingAdmin.length === 0) {
      const userId = randomUUID();
      const passwordHash = await hashPassword('Admin@123');

      await db.insert(schema.user).values({
        id: userId,
        name: 'Super Admin',
        email: 'admin@gmail.com',
        emailVerified: true,
        role: 'super_admin',
      });

      await db.insert(schema.account).values({
        id: randomUUID(),
        accountId: userId,
        providerId: 'credential',
        userId,
        password: passwordHash,
      });

      console.log('Super admin created successfully!');
      console.log('Email: admin@gmail.com');
      console.log('Password: Admin@123');
    } else {
      // Ensure existing admin has super_admin role
      if (existingAdmin[0].role !== 'super_admin') {
        await db
          .update(schema.user)
          .set({ role: 'super_admin' })
          .where(eq(schema.user.email, 'admin@gmail.com'));
        console.log('Updated existing admin to super_admin role.');
      }
      console.log('Super admin already exists, skipping.');
    }

    // Seed company profile
    const existingProfile = await db
      .select()
      .from(schema.companyProfiles)
      .limit(1);

    if (existingProfile.length === 0) {
      const [profile] = await db
        .insert(schema.companyProfiles)
        .values({
          companyName: 'Boiler Plate',
          companyDescription: 'Nextjs turbo Repo Boiler Plate',
          address: 'Kathmandu, Nepal',
          phoneNumber: '+977-9800000000',
          email: 'info@nepaltech.com',
          logoKey: '',
          footerLogoKey: '',
          faviconKey: '',
          whatsappNumber: null,
          googleMap: '<iframe>...</iframe>',
          primaryColor: '221.2 83.2% 53.3%',
          secondaryColor: '210 40% 96.1%',
          textForeground: '222.2 84% 4.9%',
          facebookUrl: 'https://facebook.com/mycompany',
          instagramUrl: 'https://instagram.com/mycompany',
          isActive: true,
        })
        .returning();

      await db
        .insert(schema.seoMetas)
        .values({
          metaTitle: 'My Awesome Page Title',
          metaDescription: 'This is a description of my awesome page.',
          canonicalUrl: 'https://example.com/canonical-url',
          metaRobots: 'index, follow',
          ogTitle: 'OG Title',
          ogDescription: 'OG Description',
          ogImageKey: 'media/seo/og-image.jpg',
          companyProfileId: profile.id,
        });

      console.log('Company profile created successfully!');
    } else {
      console.log('Company profile already exists, skipping.');
    }

    console.log('\n--- Seeding Permissions ---');
    const permissionsData = [
      { resource: 'blog', action: 'read', key: 'blog.read', description: 'View blogs' },
      { resource: 'blog', action: 'create', key: 'blog.create', description: 'Create new blogs' },
      { resource: 'blog', action: 'edit', key: 'blog.edit', description: 'Edit existing blogs' },
      { resource: 'blog', action: 'delete', key: 'blog.delete', description: 'Delete blogs' },
      
      { resource: 'testimonial', action: 'read', key: 'testimonial.read', description: 'View testimonials' },
      { resource: 'testimonial', action: 'create', key: 'testimonial.create', description: 'Create new testimonials' },
      { resource: 'testimonial', action: 'edit', key: 'testimonial.edit', description: 'Edit existing testimonials' },
      { resource: 'testimonial', action: 'delete', key: 'testimonial.delete', description: 'Delete testimonials' },
      
      { resource: 'team', action: 'read', key: 'team.read', description: 'View team members' },
      { resource: 'team', action: 'create', key: 'team.create', description: 'Create new team members' },
      { resource: 'team', action: 'edit', key: 'team.edit', description: 'Edit existing team members' },
      { resource: 'team', action: 'delete', key: 'team.delete', description: 'Delete team members' },
      
      { resource: 'faq', action: 'read', key: 'faq.read', description: 'View FAQs' },
      { resource: 'faq', action: 'create', key: 'faq.create', description: 'Create new FAQs' },
      { resource: 'faq', action: 'edit', key: 'faq.edit', description: 'Edit existing FAQs' },
      { resource: 'faq', action: 'delete', key: 'faq.delete', description: 'Delete FAQs' },
      
      { resource: 'brand', action: 'read', key: 'brand.read', description: 'View brands' },
      { resource: 'brand', action: 'create', key: 'brand.create', description: 'Create new brands' },
      { resource: 'brand', action: 'edit', key: 'brand.edit', description: 'Edit existing brands' },
      { resource: 'brand', action: 'delete', key: 'brand.delete', description: 'Delete brands' },
      
      { resource: 'user', action: 'read', key: 'user.read', description: 'View users' },
      { resource: 'user', action: 'create', key: 'user.create', description: 'Create new users' },
      { resource: 'user', action: 'edit', key: 'user.edit', description: 'Edit existing users' },
      { resource: 'user', action: 'delete', key: 'user.delete', description: 'Delete users' },
      
      { resource: 'inquiry', action: 'read', key: 'inquiry.read', description: 'View inquiries' },
      { resource: 'inquiry', action: 'delete', key: 'inquiry.delete', description: 'Delete inquiries' },

      { resource: 'order', action: 'read', key: 'order.read', description: 'View orders' },
      { resource: 'order', action: 'update', key: 'order.update', description: 'Update and send orders to courier' },
      { resource: 'order', action: 'manage', key: 'order.manage', description: 'Manage order status and fulfillment' },
      
      { resource: 'company_profile', action: 'read', key: 'company_profile.read', description: 'View company profile' },
      { resource: 'company_profile', action: 'edit', key: 'company_profile.edit', description: 'Edit company profile' },
      
      { resource: 'seo', action: 'read', key: 'seo.read', description: 'View SEO settings' },
      { resource: 'seo', action: 'edit', key: 'seo.edit', description: 'Edit SEO settings' },
      
      { resource: 'page_seo', action: 'read', key: 'page_seo.read', description: 'View page SEO' },
      { resource: 'page_seo', action: 'create', key: 'page_seo.create', description: 'Create new page SEO' },
      { resource: 'page_seo', action: 'edit', key: 'page_seo.edit', description: 'Edit existing page SEO' },
      { resource: 'page_seo', action: 'delete', key: 'page_seo.delete', description: 'Delete page SEO' },
      
      { resource: 'redirect', action: 'read', key: 'redirect.read', description: 'View redirects' },
      { resource: 'redirect', action: 'create', key: 'redirect.create', description: 'Create new redirects' },
      { resource: 'redirect', action: 'edit', key: 'redirect.edit', description: 'Edit existing redirects' },
      { resource: 'redirect', action: 'delete', key: 'redirect.delete', description: 'Delete redirects' },
      
      { resource: 'payment_settings', action: 'read', key: 'payment_settings.read', description: 'View payment settings' },
      { resource: 'payment_settings', action: 'edit', key: 'payment_settings.edit', description: 'Edit payment settings' },
      
      { resource: 'domain', action: 'read', key: 'domain.read', description: 'View custom domains' },
      { resource: 'domain', action: 'create', key: 'domain.create', description: 'Create new custom domains' },
      { resource: 'domain', action: 'edit', key: 'domain.edit', description: 'Edit existing custom domains' },
      { resource: 'domain', action: 'delete', key: 'domain.delete', description: 'Delete custom domains' },
      
      { resource: 'permission', action: 'read', key: 'permission.read', description: 'View permissions and roles' },
      { resource: 'permission', action: 'edit', key: 'permission.edit', description: 'Edit role permissions' },
      
      { resource: 'navigation', action: 'read', key: 'navigation.read', description: 'View navigation items' },
      { resource: 'navigation', action: 'edit', key: 'navigation.edit', description: 'Edit navigation items' },
      
      { resource: 'dashboard', action: 'view_stats', key: 'dashboard.view_stats', description: 'View dashboard statistics' },

      { resource: 'category', action: 'read', key: 'category.read', description: 'View categories and subcategories' },
      { resource: 'category', action: 'create', key: 'category.create', description: 'Create categories and subcategories' },
      { resource: 'category', action: 'edit', key: 'category.edit', description: 'Edit categories and subcategories' },
      { resource: 'category', action: 'delete', key: 'category.delete', description: 'Delete categories and subcategories' },

      { resource: 'product', action: 'read', key: 'product.read', description: 'View products' },
      { resource: 'product', action: 'create', key: 'product.create', description: 'Create new products and variants' },
      { resource: 'product', action: 'edit', key: 'product.edit', description: 'Edit existing products and variants' },
      { resource: 'product', action: 'delete', key: 'product.delete', description: 'Delete products and variants' },
      { resource: 'product', action: 'manage_inventory', key: 'product.manage_inventory', description: 'Manage product inventory and stock' },

      { resource: 'review', action: 'moderate', key: 'review.moderate', description: 'Moderate and approve product reviews' },

      { resource: 'discount', action: 'read', key: 'discount.read', description: 'View coupons and discounts' },
      { resource: 'discount', action: 'create', key: 'discount.create', description: 'Create new coupons' },
      { resource: 'discount', action: 'edit', key: 'discount.edit', description: 'Edit existing coupons' },
      { resource: 'discount', action: 'delete', key: 'discount.delete', description: 'Delete coupons' },
      { resource: 'delivery', action: 'read', key: 'delivery.read', description: 'View courier settings' },
      { resource: 'delivery', action: 'create', key: 'delivery.create', description: 'Create courier settings' },
      { resource: 'delivery', action: 'edit', key: 'delivery.edit', description: 'Edit courier settings' },
      { resource: 'delivery', action: 'delete', key: 'delivery.delete', description: 'Delete courier settings' },
      { resource: 'district_mapping', action: 'read', key: 'district_mapping.read', description: 'View district mappings' },
      { resource: 'district_mapping', action: 'edit', key: 'district_mapping.edit', description: 'Edit district mappings' },

      { resource: 'banner', action: 'read', key: 'banner.read', description: 'View banners' },
      { resource: 'banner', action: 'create', key: 'banner.create', description: 'Create new banners' },
      { resource: 'banner', action: 'edit', key: 'banner.edit', description: 'Edit existing banners' },
      { resource: 'banner', action: 'delete', key: 'banner.delete', description: 'Delete banners' },

      { resource: 'flash_sale', action: 'read', key: 'flash_sale.read', description: 'View flash sales' },
      { resource: 'flash_sale', action: 'create', key: 'flash_sale.create', description: 'Create new flash sales' },
      { resource: 'flash_sale', action: 'edit', key: 'flash_sale.edit', description: 'Edit flash sales and products' },
      { resource: 'flash_sale', action: 'delete', key: 'flash_sale.delete', description: 'Delete flash sales' },

      { resource: 'collection', action: 'read', key: 'collection.read', description: 'View collections' },
      { resource: 'collection', action: 'create', key: 'collection.create', description: 'Create new collections' },
      { resource: 'collection', action: 'edit', key: 'collection.edit', description: 'Edit collections and their products' },
      { resource: 'collection', action: 'delete', key: 'collection.delete', description: 'Delete collections' },
      { resource: 'newsletter', action: 'read', key: 'newsletter.read', description: 'View newsletter subscribers and campaigns' },
      { resource: 'newsletter', action: 'create', key: 'newsletter.create', description: 'Create newsletter campaigns' },
      { resource: 'newsletter', action: 'edit', key: 'newsletter.edit', description: 'Edit and send newsletter campaigns' },
      { resource: 'newsletter', action: 'delete', key: 'newsletter.delete', description: 'Delete subscribers and campaigns' },
    ];

    for (const perm of permissionsData) {
      const existing = await db
        .select()
        .from(schema.permissions)
        .where(eq(schema.permissions.key, perm.key))
        .limit(1);
      
      if (existing.length === 0) {
        await db.insert(schema.permissions).values(perm);
        console.log(`✓ Created permission: ${perm.key}`);
      }
    }

    console.log('\n--- Seeding Role Permissions ---');
    
    const allPermissions = await db.select().from(schema.permissions);
    const permissionMap = new Map(allPermissions.map(p => [p.key, p.id]));

    const rolePermissionsData = [
      { role: 'admin', permissions: [
        'blog.read', 'blog.create', 'blog.edit', 'blog.delete',
        'testimonial.read', 'testimonial.create', 'testimonial.edit', 'testimonial.delete',
        'team.read', 'team.create', 'team.edit', 'team.delete',
        'faq.read', 'faq.create', 'faq.edit', 'faq.delete',
        'brand.read', 'brand.create', 'brand.edit', 'brand.delete',
        'user.read', 'user.create',
        'inquiry.read', 'inquiry.delete',
        'order.read', 'order.update', 'order.manage',
        'company_profile.read', 'company_profile.edit',
        'seo.read', 'seo.edit',
        'page_seo.read', 'page_seo.create', 'page_seo.edit', 'page_seo.delete',
        'redirect.read', 'redirect.create', 'redirect.edit', 'redirect.delete',
        'payment_settings.read',
        'domain.read', 'domain.create', 'domain.edit', 'domain.delete',
        'permission.read', 'permission.edit',
        'navigation.read', 'navigation.edit',
        'dashboard.view_stats',
        'category.read', 'category.create', 'category.edit', 'category.delete',
        'product.read', 'product.create', 'product.edit', 'product.delete', 'product.manage_inventory',
        'review.moderate',
        'discount.read', 'discount.create', 'discount.edit', 'discount.delete',
        'delivery.read', 'delivery.create', 'delivery.edit', 'delivery.delete',
        'district_mapping.read', 'district_mapping.edit',
        'banner.read', 'banner.create', 'banner.edit', 'banner.delete',
        'flash_sale.read', 'flash_sale.create', 'flash_sale.edit', 'flash_sale.delete',
        'collection.read', 'collection.create', 'collection.edit', 'collection.delete',
        'newsletter.read', 'newsletter.create', 'newsletter.edit', 'newsletter.delete',
      ]},
      { role: 'editor', permissions: [
        'blog.read', 'blog.create', 'blog.edit', 'blog.delete',
        'testimonial.read', 'testimonial.create', 'testimonial.edit', 'testimonial.delete',
        'team.read', 'team.create', 'team.edit', 'team.delete',
        'faq.read', 'faq.create', 'faq.edit', 'faq.delete',
        'brand.read', 'brand.create', 'brand.edit', 'brand.delete',
        'inquiry.read',
        'order.read', 'order.update',
        'dashboard.view_stats',
        'category.read', 'category.create', 'category.edit',
        'product.read', 'product.create', 'product.edit',
        'review.moderate',
        'banner.read', 'banner.create', 'banner.edit', 'banner.delete',
        'flash_sale.read',
        'collection.read', 'newsletter.read',
      ]},
      { role: 'manager', permissions: [
        'blog.read',
        'testimonial.read',
        'team.read',
        'faq.read',
        'brand.read',
        'inquiry.read',
        'dashboard.view_stats',
        'category.read',
        'product.read',
        'banner.read',
        'flash_sale.read',
        'collection.read', 'newsletter.read',
      ]},
    ];

    for (const { role, permissions } of rolePermissionsData) {
      await db.delete(schema.rolePermissions).where(eq(schema.rolePermissions.role, role));
      
      for (const permKey of permissions) {
        const permId = permissionMap.get(permKey);
        if (permId) {
          await db.insert(schema.rolePermissions).values({
            role,
            permissionId: permId,
          });
        }
      }
      console.log(`✓ Assigned ${permissions.length} permissions to role: ${role}`);
    }

    console.log('\n--- Seeding Navigation Items ---');
    const existingNavItems = await db.select().from(schema.navigationItems).limit(1);

    if (existingNavItems.length === 0) {
      await db.insert(schema.navigationItems).values([
        { key: 'home', label: 'Home', path: '/', sortOrder: 1, isActive: true },
        { key: 'about', label: 'About', path: '/about', sortOrder: 2, isActive: true },
        { key: 'products', label: 'Products', path: '/products', sortOrder: 3, isActive: true },
        { key: 'blog', label: 'Blog', path: '/blog', sortOrder: 4, isActive: true },
        { key: 'contact', label: 'Contact', path: '/contact', sortOrder: 5, isActive: true },
      ]);
      console.log('✓ Navigation items seeded successfully!');
    } else {
      console.log('Navigation items already exist, skipping.');
    }

    console.log('\n✅ All permissions seeded successfully!');
  } catch (error) {
    console.error('Seed failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

seed();
