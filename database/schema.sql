IF OBJECT_ID('Users') IS NULL
CREATE TABLE Users(id uniqueidentifier NOT NULL PRIMARY KEY DEFAULT NEWID(),name nvarchar(100) NOT NULL,email nvarchar(254) NOT NULL UNIQUE,passwordHash varchar(100) NOT NULL,role varchar(20) NOT NULL CHECK(role IN ('admin','editor','author','viewer')),active bit NOT NULL DEFAULT 1,createdAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME());
IF OBJECT_ID('Sessions') IS NULL
CREATE TABLE Sessions(tokenHash char(64) PRIMARY KEY,userId uniqueidentifier NOT NULL REFERENCES Users(id),expiresAt datetime2 NOT NULL);
IF OBJECT_ID('Articles') IS NULL
CREATE TABLE Articles(id uniqueidentifier PRIMARY KEY DEFAULT NEWID(),slug nvarchar(180) NOT NULL UNIQUE,title nvarchar(180) NOT NULL,excerpt nvarchar(320) NOT NULL,category nvarchar(60) NOT NULL,cover nvarchar(2000) NOT NULL DEFAULT '',kind varchar(10) NOT NULL CHECK(kind IN ('news','video')),status varchar(10) NOT NULL CHECK(status IN ('draft','published')),authorId uniqueidentifier NOT NULL REFERENCES Users(id),blocks nvarchar(max) NOT NULL CHECK(ISJSON(blocks)=1),publishedAt datetime2 NULL,updatedAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME());
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='IX_Articles_Public') CREATE INDEX IX_Articles_Public ON Articles(status,publishedAt DESC) INCLUDE(slug,title,kind,category);
IF OBJECT_ID('Broadcasts') IS NULL
CREATE TABLE Broadcasts(id uniqueidentifier PRIMARY KEY DEFAULT NEWID(),matchId nvarchar(100) NOT NULL,territory nvarchar(80) NOT NULL,name nvarchar(120) NOT NULL,url nvarchar(2000) NOT NULL,note nvarchar(500) NOT NULL,verifiedAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME());
IF OBJECT_ID('LoginAttempts') IS NULL
CREATE TABLE LoginAttempts(email nvarchar(254) PRIMARY KEY,attempts int NOT NULL DEFAULT 0,windowStart datetime2 NOT NULL DEFAULT SYSUTCDATETIME());
IF OBJECT_ID('AuditLog') IS NULL
CREATE TABLE AuditLog(id bigint IDENTITY PRIMARY KEY,userId uniqueidentifier NULL,action nvarchar(100) NOT NULL,target nvarchar(200) NOT NULL,createdAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME());
IF OBJECT_ID('ProviderCache') IS NULL
CREATE TABLE ProviderCache(cacheKey varchar(200) PRIMARY KEY,payload nvarchar(max) NOT NULL,fetchedAt datetime2 NOT NULL,expiresAt datetime2 NOT NULL);
IF OBJECT_ID('ProviderUsage') IS NULL
CREATE TABLE ProviderUsage(provider varchar(50) NOT NULL,usageDate date NOT NULL,calls int NOT NULL,PRIMARY KEY(provider,usageDate));

IF OBJECT_ID('PasswordResets') IS NULL
CREATE TABLE PasswordResets(tokenHash char(64) NOT NULL PRIMARY KEY,userId uniqueidentifier NOT NULL REFERENCES Users(id),expiresAt datetime2 NOT NULL);
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='IX_PasswordResets_User') CREATE INDEX IX_PasswordResets_User ON PasswordResets(userId);
IF OBJECT_ID('RecoveryRequests') IS NULL
CREATE TABLE RecoveryRequests(requestKey char(64) NOT NULL PRIMARY KEY,attempts int NOT NULL,windowStart datetime2 NOT NULL);
