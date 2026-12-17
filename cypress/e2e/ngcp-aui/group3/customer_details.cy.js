/// <reference types="cypress" />

import {
    apiCreateBillingProfile,
    apiCreateCustomer,
    apiLoginAsSuperuser,
    apiRemoveBillingProfileBy,
    clickDataTableSelectedMoreMenuItem,
    getRandomNum,
    searchInDataTable,
    apiRemoveBillingVoucherByResellerId,
    apiCreateCustomerLocation,
    apiRemoveCustomerLocationBy,
    apiCreateDomain,
    apiRemoveDomainBy,
    apiCreateCustomerContact,
    apiRemoveCustomerContactBy,
    apiRemoveCustomerBy,
    deleteItemOnListPageBy,
    apiCreateCustomerPhonebook,
    apiRemoveCustomerPhonebookBy,
    apiCreateSubscriber,
    apiRemoveSubscriberBy,
    apiEditCustomerSpeeddial
} from '../../../support/e2e'

let iscloudpbx = false
let issppro = false
const ngcpConfig = Cypress.config('ngcpConfig')

const billingProfile = {
    name: 'billingProfileCustomerDetails',
    handle: 'profilehandle' + getRandomNum(),
    reseller_id: 1
}

const billingVoucher = {
    valid_until: "2026-06-05 23:59:59",
    amount: 10000,
    code: "voucherCustomerDetails",
    customer_id: 0,
    reseller_id: 1
}

const customer = {
    billing_profile_definition: 'id',
    billing_profile_id: null,
    external_id: 'customerDetailsTest',
    contact_id: 1,
    status: 'active',
    type: 'pbxaccount',
    customer_id: null
}

const customerContact = {
    reseller_id: 1,
    email: 'customerDetailsContact@example.com'
}

const customerPhonebook = {
    number: "testnumber",
    customer_id: 0,
    name: "CustomerDetailsPhonebook"
}

const domain = {
    reseller_id: 1,
    domain: 'domainCustomerDetails'
}

const location = {
    contract_id: 1,
    description: "description",
    blocks: [
      {
        ip: "1.1.1.1",
        mask: 16
      }
    ],
    name: "customerDetailsLocation"
}

const pbxGroup = {
    customer_id: 0,
    display_name: 'customerDetailsPbxGroup',
    domain_id: 0,
    is_pbx_group: true,
    password: 'sub!SUB' + getRandomNum() + '#pass$',
    pbx_extension: "1",
    pbx_hunt_cancel_mode: "cancel",
    pbx_hunt_policy: "serial",
    pbx_hunt_timeout: 10,
    username: 'customerDetailsPbxGroup'
}

const pilotSubscriber = {
    username: 'customerDetailsSubscriberCypress',
    email: 'customerDetailsSubscriberCypress@test.com',
    password: 'sub!SUB' + getRandomNum() + '#pass$',
    is_pbx_group: false,
    is_pbx_pilot: true,
    primary_number: {
        sn: 111,
        ac: 11,
        cc: 1
    },
    domain_id: 0,
    customer_id: 0
}

const speeddial = [
        {
            slot:"*001",
            destination:"CustomerDetailsSpeeddial",
            customer_id:0
        },
        {
            slot:"*002",
            destination:"CustomerDetailsSpeeddial2",
            customer_id:0
        }
    ]

context('Customer Details tests', () => {
    before(() => {
        Cypress.log({ displayName: 'API URL', message: ngcpConfig.apiHost })
        // Generate CSV file with dynamic date (current date + 1 year)
        // Format as YYYY-MM-DD HH:MM:SS
        const oneYearFromNow = new Date()
        oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1)
        const formattedDateOneYearFromNow = oneYearFromNow.toISOString()
            .replace('T', ' ')
            .substring(0, 19)

        billingVoucher.valid_until = formattedDateOneYearFromNow

        apiLoginAsSuperuser().then(authHeader => {
            Cypress.log({ displayName: 'INIT', message: 'Preparing environment...'})
            cy.request({
                method: 'GET',
                url: `${ngcpConfig.apiHost}/api/platforminfo`,
                ...authHeader
            }).then(({ body }) => {
                if (body.type === 'sppro') {
                    issppro = true
                } else {
                    issppro = false
                    cy.log('Not a SPPRO instance, skipping "Phonebook" tests...')
                }

                if (body.cloudpbx) {
                    iscloudpbx = true
                } else {
                    iscloudpbx = false
                    cy.log('Not a CloudPBX enabled instance, skipping Device deletion and "PBX Groups" tests...')
                }
            })
            apiRemoveCustomerLocationBy({ name: location.name, authHeader })
            apiRemoveBillingVoucherByResellerId({ reseller_id: billingVoucher.reseller_id, authHeader, code: billingVoucher.code })
            apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
            apiRemoveBillingProfileBy({ name: billingProfile.name, authHeader })
            apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            apiRemoveDomainBy({ domain: domain.domain, authHeader })
            cy.log('Finished data cleanup')
            apiCreateDomain({ data: domain, authHeader }).then(({ id }) => {
                pilotSubscriber.domain_id = id
                pbxGroup.domain_id = id
            })
            apiCreateBillingProfile({ data: billingProfile, authHeader }).then(({ id }) => {
                customer.billing_profile_id = id
            })
            cy.log('Finished data creation, start running tests...')
        })
    })

    after(() => {
        Cypress.log({ displayName: 'END', message: 'Starting cleanup...' })
        cy.log('Data clean up...')
        apiLoginAsSuperuser().then(authHeader => {
            if (issppro) {
                apiRemoveCustomerPhonebookBy({ name: customerPhonebook.name, authHeader })
            } else {
                cy.log('Not a SPPRO instance, skipping Customer Phonebook deletion...')
            }
            apiRemoveCustomerLocationBy({ name: location.name, authHeader })
            apiRemoveBillingVoucherByResellerId({ reseller_id: billingVoucher.reseller_id, authHeader, code: billingVoucher.code })
            apiRemoveSubscriberBy({ username: pbxGroup.username, authHeader })
            apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
            apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
            apiRemoveBillingProfileBy({ name: billingProfile.name, authHeader })
            apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            apiRemoveDomainBy({ domain: domain.domain, authHeader })
        })
        cy.log('Cleanup complete!')
    })

    context('Contact Details', () => {
        it('Edit contact settings to see if changes display in customer details', () => {
            // Setup: Create Customer and Contact
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / contact')

            cy.locationShouldBe('#/contact')

            searchInDataTable(customerContact.email, null, true, true)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            clickDataTableSelectedMoreMenuItem('contactEdit')

            cy.get('input[data-cy="firstname-field"]').type('Firstname')
            cy.get('input[data-cy="lastname-field"]').type('Lastname')
            cy.get('input[data-cy="company-field"]').type('testcompany')
            cy.get('input[data-cy="phone-num-field"]').type('123456789')
            cy.get('[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('[data-cy="aui-close-button"]').click()
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div').contains('Contact Details').click()
            cy.get('div[data-cy="customer-contactdetails-table"]').contains('Firstname Lastname').should('be.visible')
            cy.get('div[data-cy="customer-contactdetails-table"]').contains('testcompany').should('be.visible')
            cy.get('div[data-cy="customer-contactdetails-table"]').contains('123456789').should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })
    })

    context('Fraud Limits', () => {
        it('Try to edit Fraud limits with invalid values', () => {
            // Setup: Create Customer and Contact
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div').contains('Fraud Limits').click()
            cy.get('button[data-cy="aui-customerfraudlimits-email-add-button"]:first').click()
            cy.get('input[data-cy="aui-customerfraudlimits-notify-email"]:first').type('invalidmail')
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('label[data-cy="aui-customerfraudlimits-notify-email"]:first').find('div[role="alert"]').contains('Input must be a valid email address').should('be.visible')
            cy.get('input[data-cy="aui-customerfraudlimits-notify-email"]:first').clear().type('testmail@mail.com')
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('input[data-cy="aui-customerfraudlimits-notify-email"][value="testmail@mail.com"]').should('not.exist')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })

        it('Add/Delete/Reset fraud limits and emails to customer details', () => {
            // Setup: Create Customer and Contact
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div').contains('Fraud Limits').click()
            cy.get('input[data-cy="customer-fraud-limit"]:first').type('100')
            cy.get('button[data-cy="aui-customerfraudlimits-email-add-button"]:first').click()
            cy.get('input[data-cy="aui-customerfraudlimits-notify-email"]:first').type('testmail@template.com')
            cy.get('input[data-cy="customer-fraud-limit"]:last').type('200')
            cy.get('button[data-cy="aui-customerfraudlimits-email-add-button"]:last').click()
            cy.get('input[data-cy="aui-customerfraudlimits-notify-email"]:last').type('testmail2@template.com')
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('input[data-cy="customer-fraud-limit"][value="100"]').should('be.visible')
            cy.get('input[data-cy="aui-customerfraudlimits-notify-email"][value="testmail@template.com"]').should('be.visible')
            cy.get('input[data-cy="customer-fraud-limit"][value="200"]').should('be.visible')
            cy.get('input[data-cy="aui-customerfraudlimits-notify-email"][value="testmail2@template.com"]').should('be.visible')
            cy.get('input[data-cy="customer-fraud-limit"]:first').type('500')
            cy.get('input[data-cy="customer-fraud-limit"]:last').type('1000')
            cy.get('button[data-cy="aui-customerfraudlimits-notify-email-delete"]:first').click()
            cy.get('button[data-cy="aui-customerfraudlimits-notify-email-delete"]:last').click()
            cy.get('button[data-cy="aui-reset-button"]').click()
            cy.get('input[data-cy="customer-fraud-limit"][value="100"]').should('be.visible')
            cy.get('input[data-cy="aui-customerfraudlimits-notify-email"][value="testmail@template.com"]').should('be.visible')
            cy.get('input[data-cy="customer-fraud-limit"][value="200"]').should('be.visible')
            cy.get('input[data-cy="aui-customerfraudlimits-notify-email"][value="testmail2@template.com"]').should('be.visible')
            cy.get('button[data-cy="aui-customerfraudlimits-notify-email-delete"]:first').click()
            cy.get('button[data-cy="aui-customerfraudlimits-notify-email-delete"]').click()
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('input[data-cy="aui-customerfraudlimits-notify-email"][value="testmail@template.com"]').should('not.exist')
            cy.get('input[data-cy="aui-customerfraudlimits-notify-email"][value="testmail2@template.com"]').should('not.exist')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })
    })

    context('Locations', () => {
        it('Try to create location with invalid values', () => {
            // Setup: Create Customer and Contact
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div').contains('Locations').click()
            cy.get('a[data-cy="aui-list-action--add"]').click()
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('label[data-cy="location-name"]').find('div[role="alert"]').contains('Input is required').should('be.visible')
            cy.get('label[data-cy="location-description"]').find('div[role="alert"]').contains('Input is required').should('be.visible')
            cy.get('label[data-cy="location-ip"]').find('div[role="alert"]').contains('Input is required').should('be.visible')
            cy.get('input[data-cy="location-ip"]').type('testip')
            cy.get('input[data-cy="locationblock-mask"]').type('ts')
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('label[data-cy="location-ip"]').find('div[role="alert"]').contains('Input must be a valid IPv4 or IPv6').should('be.visible')
            cy.get('label[data-cy="locationblock-mask"]').find('div[role="alert"]').contains('Input must be a valid number').should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })

        it('Create a location', () => {
            // Setup: Create Customer and Contact, remove Customer Location if exists
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerLocationBy({ name: location.name, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div').contains('Locations').click()
            cy.get('a[data-cy="aui-list-action--add"]').click()
            cy.get('input[data-cy="location-name"]').type(location.name)
            cy.get('input[data-cy="location-description"]').type(location.description)
            cy.get('input[data-cy="location-ip"]').type(location.blocks[0].ip)
            cy.get('input[data-cy="locationblock-mask"]').type(location.blocks[0].mask)
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('td[data-cy="q-td--name"]').contains(location.name).should('be.visible')
            cy.get('td[data-cy="q-td--description"]').contains(location.description).should('be.visible')
            cy.get('td[data-cy="q-td--blocks-grp"]').contains(location.blocks[0].ip + "/" + location.blocks[0].mask).should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerLocationBy({ name: location.name, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })

        it('Edit a location', () => {
            // Setup: Create Customer, Contact and Location
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerLocationBy({ name: location.name, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader }).then(({ id }) => {
                        apiCreateCustomerLocation({ data: { ...location, contract_id: id }, authHeader })
                    })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div').contains('Locations').click()
            searchInDataTable(location.name, null, true, true)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerLocationEdit"]').click()
            cy.get('input[data-cy="location-description"]').clear().type('testdescription')
            cy.get('button[data-cy="location-block-add"]').click()
            cy.get('input[data-cy="location-ip"]:last').type('192.168.1.1')
            cy.get('input[data-cy="locationblock-mask"]:last').type('24')
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('[data-cy="aui-close-button"]').click()
            cy.get('td[data-cy="q-td--description"]').contains('testdescription').should('be.visible')
            cy.get('td[data-cy="q-td--blocks-grp"]').contains(location.blocks[0].ip + "/" + location.blocks[0].mask).should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerLocationBy({ name: location.name, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })

        it('Delete a location', () => {
            // Setup: Create Customer, Contact and Location
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerLocationBy({ name: location.name, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader }).then(({ id }) => {
                        apiCreateCustomerLocation({ data: { ...location, contract_id: id }, authHeader })
                    })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div').contains('Locations').click()
            deleteItemOnListPageBy(location.name, null, true, true)

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerLocationBy({ name: location.name, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })
    })

    context('PBX Groups', () => {
        it('Try to create pbx group with invalid values', function () {
            if (!iscloudpbx) {
                cy.log('CloudPBX is not enabled, skipping PBX group tests...')
                this.skip()
            }

            // Setup: Create Customer and Contact
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader }).then(({ id }) => {
                        apiCreateSubscriber({ data: { ...pilotSubscriber, customer_id: id }, authHeader })
                    })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div').contains('PBX Groups').click()
            cy.get('a[data-cy="aui-list-action--add"]').click()
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('label[data-cy="pbxgroup-display_name"]').find('div[role="alert"]').contains('Input is required').should('be.visible')
            cy.get('label[data-cy="pbxgroup-pbx_extension"]').find('div[role="alert"]').contains('Input is required').should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })

        it('Create a pbx group', function () {
            if (!iscloudpbx) {
                cy.log('CloudPBX is not enabled, skipping PBX group tests...')
                this.skip()
            }

            // Setup: Create Customer and Contact, remove PBX Group if exists
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pbxGroup.username, authHeader })
                apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader }).then(({ id }) => {
                        apiCreateSubscriber({ data: { ...pilotSubscriber, customer_id: id }, authHeader })
                    })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div').contains('PBX Groups').click()
            cy.get('a[data-cy="aui-list-action--add"]').click()
            cy.get('input[data-cy="pbxgroup-display_name"]').type(pbxGroup.display_name)
            cy.get('input[data-cy="pbxgroup-pbx_extension"]').type(pbxGroup.pbx_extension)
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('td[data-cy="q-td--display-name"]').contains(pbxGroup.display_name).should('be.visible')
            cy.get('td[data-cy="q-td--pbx-extension"]').contains(pbxGroup.pbx_extension).should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pbxGroup.username, authHeader })
                apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })

        it('Edit a pbx group', function () {
            if (!iscloudpbx) {
                cy.log('CloudPBX is not enabled, skipping PBX group tests...')
                this.skip()
            }

            // Setup: Create Customer, Contact and PBX Group
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pbxGroup.username, authHeader })
                apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader }).then(({ id }) => {
                        apiCreateSubscriber({ data: { ...pilotSubscriber, customer_id: id }, authHeader })
                        apiCreateSubscriber({ data: { ...pbxGroup, customer_id: id }, authHeader })
                    })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div').contains('PBX Groups').click()
            searchInDataTable(pbxGroup.username)
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetailsPbxGroupEdit"]').click()
            cy.get('input[data-cy="pbxgroup-pbx_hunt_timeout"]').clear().type('5')
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('[data-cy="aui-close-button"]').click()
            cy.get('td[data-cy="q-td--pbx-hunt-timeout"]').contains(5).should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pbxGroup.username, authHeader })
                apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })

       it('Delete a pbx group', function () {
            if (!iscloudpbx) {
                cy.log('CloudPBX is not enabled, skipping PBX group tests...')
                this.skip()
            }

            // Setup: Create Customer, Contact and PBX Group
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pbxGroup.username, authHeader })
                apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader }).then(({ id }) => {
                        apiCreateSubscriber({ data: { ...pilotSubscriber, customer_id: id }, authHeader })
                        apiCreateSubscriber({ data: { ...pbxGroup, customer_id: id }, authHeader })
                    })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div').contains('PBX Groups').click()
            deleteItemOnListPageBy(pbxGroup.username, 'Name')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pbxGroup.username, authHeader })
                apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })
    })

    context('Phonebook', () => {
        it('Try to create phonebook entry with invalid values', function () {
            if (!issppro) {
                cy.log("Instance is CE, not PRO. Skipping phonebook tests...")
                this.skip()
            }

            // Setup: Create Customer and Contact
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Phonebook').click()
            cy.get('a[data-cy="aui-list-action--add"]').click()
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('label[data-cy="phonebook-name"]').find('div[role="alert"]').contains('Input is required').should('be.visible')
            cy.get('label[data-cy="phonebook-number"]').find('div[role="alert"]').contains('Input is required').should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })

        it('Create a phonebook', function () {
            if (!issppro) {
                cy.log("Instance is CE, not PRO. Skipping phonebook tests...")
                this.skip()
            }

            // Setup: Create Customer and Contact, delete Phonebook if exists
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerPhonebookBy({ name: customerPhonebook.name, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Phonebook').click()
            cy.get('a[data-cy="aui-list-action--add"]').click()
            cy.get('input[data-cy="phonebook-name"]').type(customerPhonebook.name)
            cy.get('input[data-cy="phonebook-number"]').type(customerPhonebook.number)
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('td[data-cy="q-td--name"]').contains(customerPhonebook.name).should('be.visible')
            cy.get('td[data-cy="q-td--number"]').contains(customerPhonebook.number).should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerPhonebookBy({ name: customerPhonebook.name, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })

        it('Edit a phonebook', function () {
            if (!issppro) {
                cy.log("Instance is CE, not PRO. Skipping phonebook tests...")
                this.skip()
            }

            // Setup: Create Customer, Contact and Phonebook
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerPhonebookBy({ name: customerPhonebook.name, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader }).then(({ id }) => {
                            apiCreateCustomerPhonebook({ data: { ...customerPhonebook, customer_id: id }, authHeader })
                    })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Phonebook').click()
            searchInDataTable(customerPhonebook.name, 'Name')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetailsPhonebookEntryEdit"]').click()
            cy.get('input[data-cy="phonebook-number"]').clear().type('anothertestnumber')
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('[data-cy="aui-close-button"]').click()
            cy.get('td[data-cy="q-td--number"]').contains('anothertestnumber').should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerPhonebookBy({ name: customerPhonebook.name, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })

        it('Delete a phonebook', function () {
            if (!issppro) {
                cy.log("Instance is CE, not PRO. Skipping phonebook tests...")
                this.skip()
            }

            // Setup: Create Customer, Contact and Phonebook
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerPhonebookBy({ name: customerPhonebook.name, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader }).then(({ id }) => {
                            apiCreateCustomerPhonebook({ data: { ...customerPhonebook, customer_id: id }, authHeader })
                    })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Phonebook').click()
            deleteItemOnListPageBy(customerPhonebook.name, 'Name')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerPhonebookBy({ name: customerPhonebook.name, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })
    })

    context('Resellers', () => {
        it('Check if reseller values are correct', () => {
            // Setup: Create Customer and Contact
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Reseller').click()
            cy.get('td[class="text-left"]').contains('1').should('be.visible')
            cy.get('td[class="text-left"]').contains('default').should('be.visible')
            cy.get('td[class="text-left"]').contains('active').should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })
    })

    context('Speeddial', () => {
        it('Create multiple Speeddials', () => {
            // Setup: Create Customer and Subscriber
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader }).then(({ id }) => {
                        apiCreateSubscriber({ data: { ...pilotSubscriber, customer_id: id }, authHeader })
                    })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.intercept('GET', '**/api/v2/customerspeeddials/**').as('getCustomerSpeeddialPage')
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Speed Dial').click()

            cy.wait('@getCustomerSpeeddialPage')
            cy.get('button[data-cy="q-btn--1"][aria-disabled="true"]').should('not.exist')
            cy.get('div[data-cy="aui-list-action--0"]').click()
            cy.get('button[data-cy="aui-speeddial-add-another"]').click()
            cy.qSelect({ dataCy: 'aui-speeddial-slot', itemContains: speeddial[0].slot })
            cy.get('input[data-cy="aui-speeddial-destination"]').type(speeddial[0].destination)
            cy.get('button[data-cy="aui-speeddial-add-another"]').click()
            cy.qSelect({ dataCy: 'aui-speeddial-slot', itemContains: speeddial[1].slot, last: true })
            cy.get('input[data-cy="aui-speeddial-destination"]:last').type(speeddial[1].destination)
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('button[data-cy="aui-close-button"]').click()
            cy.get('td[data-cy="q-td--slot"]:first').contains(speeddial[0].slot).should('be.visible')
            cy.get('td[data-cy="q-td--slot"]:last').contains(speeddial[1].slot).should('be.visible')
            cy.get('td[data-cy="q-td--destination"]:first').contains(speeddial[0].destination).should('be.visible')
            cy.get('td[data-cy="q-td--destination"]:last').contains(speeddial[1].destination).should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })

        it('Edit and save Speeddials', () => {
            // Setup: Create Customer, Subsriber and Speeddial
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader }).then(({ id }) => {
                        apiCreateSubscriber({ data: { ...pilotSubscriber, customer_id: id }, authHeader })
                        speeddial[0].customer_id = Number(id)
                        speeddial[1].customer_id = Number(id)
                        apiEditCustomerSpeeddial({ data: speeddial, authHeader})
                    })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.intercept('GET', '**/api/v2/customerspeeddials/**').as('getCustomerSpeeddialPage')
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Speed Dial').click()

            cy.wait('@getCustomerSpeeddialPage')
            cy.get('button[data-cy="q-btn--1"][aria-disabled="true"]').should('not.exist')
            cy.get('div[data-cy="aui-list-action--0"]').click()
            cy.get('input[data-cy="aui-speeddial-destination"]:first').clear().type('testdestination')
            cy.get('input[data-cy="aui-speeddial-destination"]:last').clear().type('seconddestination')
            cy.get('button[data-cy="aui-save-button"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('button[data-cy="aui-close-button"]').click()
            cy.get('td[data-cy="q-td--slot"]:first').contains(speeddial[0].slot).should('be.visible')
            cy.get('td[data-cy="q-td--slot"]:last').contains(speeddial[1].slot).should('be.visible')
            cy.get('td[data-cy="q-td--destination"]:first').contains('testdestination').should('be.visible')
            cy.get('td[data-cy="q-td--destination"]:last').contains('seconddestination').should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })

        it('Edit and reset Speeddials', () => {
            // Setup: Create Customer, Subsriber and Speeddial
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader }).then(({ id }) => {
                        apiCreateSubscriber({ data: { ...pilotSubscriber, customer_id: id }, authHeader })
                        speeddial[0].customer_id = Number(id)
                        speeddial[1].customer_id = Number(id)
                        apiEditCustomerSpeeddial({ data: speeddial, authHeader})
                    })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.intercept('GET', '**/api/v2/customerspeeddials/**').as('getCustomerSpeeddialPage')
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Speed Dial').click()

            cy.wait('@getCustomerSpeeddialPage')
            cy.get('button[data-cy="q-btn--1"][aria-disabled="true"]').should('not.exist')
            cy.get('div[data-cy="aui-list-action--0"]').click()
            cy.get('input[data-cy="aui-speeddial-destination"]:first').clear().type('testdestination')
            cy.get('input[data-cy="aui-speeddial-destination"]:last').clear().type('seconddestination')
            cy.get('button[data-cy="aui-reset-button"]').click()
            cy.get('button[data-cy="aui-close-button"]').click()
            cy.get('td[data-cy="q-td--slot"]:first').contains(speeddial[0].slot).should('be.visible')
            cy.get('td[data-cy="q-td--slot"]:last').contains(speeddial[1].slot).should('be.visible')
            cy.get('td[data-cy="q-td--destination"]:first').contains(speeddial[0].destination).should('be.visible')
            cy.get('td[data-cy="q-td--destination"]:last').contains(speeddial[1].destination).should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })

        it('Delete Speeddial', () => {
            // Setup: Create Customer, Subsriber and Speeddial
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader }).then(({ id }) => {
                        apiCreateSubscriber({ data: { ...pilotSubscriber, customer_id: id }, authHeader })
                        speeddial[0].customer_id = Number(id)
                        speeddial[1].customer_id = Number(id)
                        apiEditCustomerSpeeddial({ data: speeddial, authHeader})
                    })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.intercept('GET', '**/api/v2/customerspeeddials/**').as('getCustomerSpeeddialPage')
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Speed Dial').click()

            cy.wait('@getCustomerSpeeddialPage')
            cy.get('button[data-cy="q-btn--1"][aria-disabled="true"]').should('not.exist')
            cy.get('div[data-cy="aui-list-action--0"]').click()
            cy.get('button[data-cy="aui-speeddial-delete"]:first').click()
            cy.get('[data-cy="btn-confirm"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('button[data-cy="aui-speeddial-delete"]:first').click()
            cy.get('[data-cy="btn-confirm"]').click()
            cy.get('div[role="alert"]').should('have.class', 'bg-positive')
            cy.get('button[data-cy="aui-close-button"]').click()
            cy.contains('.q-table__bottom--nodata', 'No data available').should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })
    })

    context('Subscribers', () => {
        it('Check if add page redirect to correct page', () => {
            // Setup: Create Customer, Contact and PBX Group
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerLocationBy({ name: location.name, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader }).then(({ id }) => {
                        apiCreateSubscriber({ data: { ...pilotSubscriber, customer_id: id }, authHeader })
                    })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Subscribers').click()
            cy.get('a[data-cy="aui-list-action--add"]').click()
            cy.get('label[data-cy="aui-select-domain"]').should('exist')
            cy.get('label[data-cy="aui-input-subscriber-username"]').should('exist')
            cy.get('label[data-cy="subscriber-sip-username"]').should('exist')
            cy.get('label[data-cy="subscriber-sip-password"]').should('exist')
            cy.get('label[data-cy="subscriber-web-username"]').should('exist')
            cy.get('label[data-cy="subscriber-web-password"]').should('exist')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })

        it('Check if edit page contents are correct', () => {
            // Setup: Create Customer, Contact and PBX Group
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerLocationBy({ name: location.name, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader }).then(({ id }) => {
                        apiCreateSubscriber({ data: { ...pilotSubscriber, customer_id: id }, authHeader })
                    })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Subscribers').click()
            searchInDataTable(pilotSubscriber.username, 'Username')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerSubscriberEdit"]').click()
            cy.get('label[data-cy="aui-select-domain"] span').contains(domain.domain).should('be.visible')
            cy.get('input[data-cy="subscriber-email"][value="' + pilotSubscriber.email + '"').should('be.visible')
            cy.get('input[data-cy="subscriber-sip-username"][value="' + pilotSubscriber.username + '"]').should('be.visible')
            cy.get('input[data-cy="subscriber-sip-password"][value="' + pilotSubscriber.password + '"]').should('be.visible')
            cy.get('input[data-cy="subscriber-web-username"][value="' + pilotSubscriber.username + '"]').should('be.visible')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })

        it('Delete subscriber', () => {
            // Setup: Create Customer, Contact and PBX Group
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveCustomerLocationBy({ name: location.name, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
                apiCreateCustomerContact({ data: customerContact, authHeader }).then(({ id }) => {
                    apiCreateCustomer({ data: { ...customer, contact_id: id }, authHeader }).then(({ id }) => {
                        apiCreateSubscriber({ data: { ...pilotSubscriber, customer_id: id }, authHeader })
                    })
                })
            })

            cy.quickLoginAUI(ngcpConfig.username, ngcpConfig.password)
            cy.navigateMainMenu('settings / customer')
            cy.locationShouldBe('#/customer')
            searchInDataTable(customer.external_id, 'External #')
            cy.get('div[class="aui-data-table"] .q-checkbox').click()
            cy.get('button[data-cy="aui-list-action--edit-menu-btn"]').click()
            cy.get('a[data-cy="aui-data-table-row-menu--customerDetails"]').click()
            cy.get('div[data-cy="aui-detail-page-menu"] div').contains('Subscribers').click()
            deleteItemOnListPageBy(pilotSubscriber.username, 'Username')

            // Cleanup
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: pilotSubscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveCustomerContactBy({ email: customerContact.email, authHeader })
            })
        })
    })
})
