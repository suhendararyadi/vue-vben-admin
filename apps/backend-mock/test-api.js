#!/usr/bin/env node

/**
 * Script untuk testing API endpoints dengan database
 * Jalankan dengan: node test-api.js
 */

import http from 'node:http';
import https from 'node:https';
import { URL } from 'node:url';

// Configuration
const BASE_URL = 'http://localhost:3100';
const TEST_USER = {
  username: 'vben',
  password: '123456',
};

let accessToken = '';

// Helper function untuk HTTP requests
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const client = isHttps ? https : http;

    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    };

    const req = client.request(requestOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({
            status: res.statusCode,
            data: jsonData,
            headers: res.headers,
          });
        } catch {
          resolve({ status: res.statusCode, data, headers: res.headers });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (options.body) {
      req.write(JSON.stringify(options.body));
    }

    req.end();
  });
}

// Test functions
async function testLogin() {
  console.log('\n🔐 Testing Login API...');
  try {
    const response = await makeRequest(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      body: TEST_USER,
    });

    if (response.status === 200 && response.data.code === 0) {
      accessToken = response.data.data.accessToken;
      console.log('✅ Login successful');
      console.log(`   User: ${response.data.data.realName}`);
      console.log(`   Roles: ${response.data.data.roles.join(', ')}`);
      return true;
    } else {
      console.log('❌ Login failed:', response.data.message || 'Unknown error');
      return false;
    }
  } catch (error) {
    console.log('❌ Login error:', error.message);
    return false;
  }
}

async function testUserInfo() {
  console.log('\n👤 Testing User Info API...');
  try {
    const response = await makeRequest(`${BASE_URL}/api/user/info`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (response.status === 200 && response.data.code === 0) {
      console.log('✅ User info retrieved successfully');
      console.log(`   Username: ${response.data.data.username}`);
      console.log(`   Real Name: ${response.data.data.realName}`);
      return true;
    } else {
      console.log(
        '❌ User info failed:',
        response.data.message || 'Unknown error',
      );
      return false;
    }
  } catch (error) {
    console.log('❌ User info error:', error.message);
    return false;
  }
}

async function testUserCodes() {
  console.log('\n🔑 Testing User Codes API...');
  try {
    const response = await makeRequest(`${BASE_URL}/api/user/codes`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (response.status === 200 && response.data.code === 0) {
      console.log('✅ User codes retrieved successfully');
      console.log(`   Codes count: ${response.data.data.length}`);
      console.log(
        `   Sample codes: ${response.data.data.slice(0, 3).join(', ')}`,
      );
      return true;
    } else {
      console.log(
        '❌ User codes failed:',
        response.data.message || 'Unknown error',
      );
      return false;
    }
  } catch (error) {
    console.log('❌ User codes error:', error.message);
    return false;
  }
}

async function testMenus() {
  console.log('\n📋 Testing Menus API...');
  try {
    const response = await makeRequest(`${BASE_URL}/api/menu/all`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (response.status === 200 && response.data.code === 0) {
      console.log('✅ Menus retrieved successfully');
      console.log(`   Menu items count: ${response.data.data.length}`);
      if (response.data.data.length > 0) {
        console.log(`   First menu: ${response.data.data[0].name}`);
      }
      return true;
    } else {
      console.log('❌ Menus failed:', response.data.message || 'Unknown error');
      return false;
    }
  } catch (error) {
    console.log('❌ Menus error:', error.message);
    return false;
  }
}

async function testHealthCheck() {
  console.log('\n🏥 Testing Health Check...');
  try {
    const response = await makeRequest(`${BASE_URL}/api/test`);

    if (response.status === 200) {
      console.log('✅ Health check passed');
      return true;
    } else {
      console.log('❌ Health check failed');
      return false;
    }
  } catch (error) {
    console.log('❌ Health check error:', error.message);
    return false;
  }
}

// Main test runner
async function runTests() {
  console.log('🚀 Starting API Tests...');
  console.log(`📍 Base URL: ${BASE_URL}`);

  const results = {
    healthCheck: false,
    login: false,
    userInfo: false,
    userCodes: false,
    menus: false,
  };

  // Test health check first
  results.healthCheck = await testHealthCheck();

  if (!results.healthCheck) {
    console.log(
      '\n❌ Server tidak dapat diakses. Pastikan server berjalan di',
      BASE_URL,
    );
    process.exit(1);
  }

  // Test authentication flow
  results.login = await testLogin();

  if (!results.login) {
    console.log(
      '\n❌ Login gagal. Pastikan database sudah di-seed dengan data mock.',
    );
    process.exit(1);
  }

  // Test protected endpoints
  results.userInfo = await testUserInfo();
  results.userCodes = await testUserCodes();
  results.menus = await testMenus();

  // Summary
  console.log('\n📊 Test Results Summary:');
  console.log('========================');
  Object.entries(results).forEach(([test, passed]) => {
    const status = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${status} ${test}`);
  });

  const allPassed = Object.values(results).every(Boolean);

  if (allPassed) {
    console.log('\n🎉 Semua test berhasil! Backend siap untuk production.');
    process.exit(0);
  } else {
    console.log('\n⚠️  Beberapa test gagal. Periksa konfigurasi dan database.');
    process.exit(1);
  }
}

// Run tests
runTests().catch(console.error);

export { makeRequest, runTests };
